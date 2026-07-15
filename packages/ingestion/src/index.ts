/**
 * Main ingestion orchestrator.
 * Composes chunker → extractor → confidence scorer → database storage.
 */

import { readFileSync } from 'fs';
import { randomUUID } from 'crypto';
import type { TextChunk, ExtractedEntity, IngestionResult } from './types.js';
import { chunk } from './chunker.js';
import { extract } from './extractor.js';
import { scoreConfidence } from './confidence.js';
import type { Document, Chunk, Concept, Relationship, Evidence } from '@lacewing/knowledge-core';

export interface IngestionConfig {
  ollamaHost: string;
  ollamaModel: string;
  chunkSize?: number;
  chunkOverlap?: number;
}

export interface Repos {
  documents: { create: (data: Omit<Document, 'id' | 'createdAt'>) => Promise<Document> };
  chunks: { create: (data: Omit<Chunk, 'id' | 'createdAt'>) => Promise<Chunk> };
  concepts: {
    create: (data: Omit<Concept, 'id' | 'createdAt'>) => Promise<Concept>;
  };
  relationships: {
    create: (data: Omit<Relationship, 'id' | 'createdAt'>) => Promise<Relationship>;
  };
  evidence: {
    create: (data: Omit<Evidence, 'id'>) => Promise<Evidence>;
  };
}

/**
 * Ingest a markdown document: read file → chunk → extract → score → store with status=proposed.
 *
 * @param filePath Path to markdown file (e.g., "examples/mcp.md")
 * @param repos Database repositories for storing results
 * @param config Ingestion configuration (Ollama host/model, chunk sizes)
 * @returns IngestionResult with counts and error log
 *
 * @example
 * const result = await ingestMarkdown('examples/mcp.md', repos, config);
 * console.log(`Created ${result.conceptsCreated} concepts`);
 */
export async function ingestMarkdown(
  filePath: string,
  repos: Repos,
  config: IngestionConfig,
): Promise<IngestionResult> {
  const errors: Array<{ chunk?: string; message: string }> = [];
  let documentsCreated = 0;
  let chunksCreated = 0;
  let conceptsCreated = 0;
  let relationshipsCreated = 0;
  let evidenceCreated = 0;

  try {
    // Read markdown file
    let markdown: string;
    try {
      markdown = readFileSync(filePath, 'utf-8');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to read file';
      return {
        source: filePath,
        status: 'failed',
        documentsCreated: 0,
        chunksCreated: 0,
        conceptsCreated: 0,
        relationshipsCreated: 0,
        evidenceCreated: 0,
        errors: [{ message }],
      };
    }

    // Create document record
    const docId = randomUUID();
    const docTitle = filePath.split('/').pop() || filePath;
    const doc = await repos.documents.create({
      title: docTitle,
      content: markdown,
      source: filePath,
    });
    documentsCreated = 1;

    // Step 1: Chunk the document
    const chunkOpts: { chunkSize?: number; overlap?: number } = {};
    if (config.chunkSize !== undefined) chunkOpts.chunkSize = config.chunkSize;
    if (config.chunkOverlap !== undefined) chunkOpts.overlap = config.chunkOverlap;
    const chunks = chunk(markdown, filePath, chunkOpts);

    if (chunks.length === 0) {
      return {
        source: filePath,
        status: 'partial',
        documentsCreated,
        chunksCreated: 0,
        conceptsCreated: 0,
        relationshipsCreated: 0,
        evidenceCreated: 0,
        errors: [{ message: 'No content to chunk' }],
      };
    }

    // Store chunks
    const storedChunks = new Map<string, Chunk>();
    for (const textChunk of chunks) {
      try {
        const stored = await repos.chunks.create({
          documentId: docId,
          content: textChunk.content,
          metadata: { index: textChunk.index, offset: textChunk.offset },
        });
        storedChunks.set(textChunk.id, stored);
        chunksCreated += 1;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to store chunk';
        errors.push({ chunk: `chunk-${textChunk.index}`, message });
      }
    }

    // Step 2: Extract entities from each chunk
    const conceptMap = new Map<string, Concept>(); // name → concept for dedup
    const relationshipBatch: Array<{
      sourceConcept: Concept;
      targetConcept: Concept;
      type: string;
    }> = [];

    for (const textChunk of chunks) {
      try {
        const extracted = await extract(textChunk, {
          host: config.ollamaHost,
          model: config.ollamaModel,
        });

        const storedChunk = storedChunks.get(textChunk.id);

        // Step 3: Score and store concepts
        for (const entity of extracted.concepts) {
          if (!entity.name) continue;

          // Deduplicate by name (case-insensitive)
          const normalizedName = entity.name.toLowerCase().trim();
          if (conceptMap.has(normalizedName)) {
            // Already processed in this batch; will update confidence later
            continue;
          }

          const scores = scoreConfidence(entity);

          try {
            const concept = await repos.concepts.create({
              name: entity.name || 'Unknown',
              type: entity.entityType || 'concept',
              description: entity.description || '',
              confidence: scores.final,
              status: 'proposed',
            });

            conceptMap.set(normalizedName, concept);
            conceptsCreated += 1;

            // Store evidence
            const evidence = await repos.evidence.create({
              entityType: 'concept',
              entityId: concept.id,
              sourceDocumentId: docId,
              sourceChunkId: storedChunk?.id ?? null,
              extractionMethod: 'ollama-json',
              extractedAt: new Date(),
              rawExtraction: entity.rawExtraction || {},
            });
            evidenceCreated += 1;
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Failed to store concept';
            errors.push({ chunk: `${textChunk.index}`, message });
          }
        }

        // Queue relationships for batch processing (to ensure both concepts exist)
        for (const entity of extracted.relationships) {
          if (entity.source && entity.target) {
            relationshipBatch.push({
              sourceConcept: { name: entity.source } as Concept,
              targetConcept: { name: entity.target } as Concept,
              type: entity.relationshipType || 'related-to',
            });
          }
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to extract from chunk';
        errors.push({ chunk: `${textChunk.index}`, message });
      }
    }

    // Step 4: Store relationships (now that concepts are created)
    for (const rel of relationshipBatch) {
      const sourceNorm = rel.sourceConcept.name.toLowerCase().trim();
      const targetNorm = rel.targetConcept.name.toLowerCase().trim();

      const sourceConcept = conceptMap.get(sourceNorm);
      const targetConcept = conceptMap.get(targetNorm);

      // Only create relationship if both concepts exist
      if (sourceConcept && targetConcept) {
        try {
          const relationship = await repos.relationships.create({
            sourceConceptId: sourceConcept.id,
            targetConceptId: targetConcept.id,
            relationshipType: rel.type,
            confidence: 0.5, // relationships default to medium confidence
            status: 'proposed',
          });

          relationshipsCreated += 1;

          // Store evidence for relationship
          const evidence = await repos.evidence.create({
            entityType: 'relationship',
            entityId: relationship.id,
            sourceDocumentId: docId,
            sourceChunkId: null, // chunk-level evidence not tracked for relationships
            extractionMethod: 'ollama-json',
            extractedAt: new Date(),
            rawExtraction: { source: rel.sourceConcept.name, target: rel.targetConcept.name },
          });
          evidenceCreated += 1;
        } catch (err) {
          const message = err instanceof Error ? err.message : 'Failed to store relationship';
          errors.push({ message });
        }
      }
    }

    const status =
      errors.length === 0
        ? 'success'
        : conceptsCreated > 0 || relationshipsCreated > 0
          ? 'partial'
          : 'failed';

    return {
      source: filePath,
      status,
      documentsCreated,
      chunksCreated,
      conceptsCreated,
      relationshipsCreated,
      evidenceCreated,
      errors,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during ingestion';
    return {
      source: filePath,
      status: 'failed',
      documentsCreated: 0,
      chunksCreated: 0,
      conceptsCreated: 0,
      relationshipsCreated: 0,
      evidenceCreated: 0,
      errors: [{ message }],
    };
  }
}

/**
 * Re-export types and utilities for consumers
 */
export type {
  TextChunk,
  ExtractedEntity,
  ExtractedEntities,
  IngestionResult,
  ConfidenceScores,
} from './types.js';
export { chunk } from './chunker.js';
export { extract } from './extractor.js';
export { scoreConfidence, getConfidenceLevel } from './confidence.js';
