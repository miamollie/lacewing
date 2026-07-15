/**
 * Types for the ingestion pipeline.
 * Handles markdown chunking, LLM extraction, and confidence scoring.
 */

/**
 * A chunk of text extracted from a source document.
 * Preserves metadata for traceability back to source.
 */
export interface TextChunk {
  /** Unique identifier for this chunk */
  id: string;
  /** The actual text content of the chunk */
  content: string;
  /** Source markdown filename or path */
  source: string;
  /** Index of this chunk in the document (0-based) */
  index: number;
  /** Character offset in original document where this chunk starts */
  offset: number;
  /** Character count of this chunk */
  length: number;
}

/**
 * An extracted concept or relationship, raw from LLM.
 * May have incomplete or uncertain data; confidence scoring comes later.
 */
export interface ExtractedEntity {
  type: 'concept' | 'relationship';
  // For concepts
  name?: string | null;
  entityType?: string | null; // e.g., "pattern", "tool", "concept"
  description?: string | null;
  llmConfidence?: number | undefined; // 0–1, from LLM self-report
  // For relationships (always extracted as pair with context)
  source?: string | null; // source concept name
  target?: string | null; // target concept name
  relationshipType?: string | null; // e.g., "enables", "related-to"
  // Raw data for inspection/debugging
  rawExtraction: Record<string, unknown>;
}

/**
 * All entities extracted from a single chunk.
 */
export interface ExtractedEntities {
  chunk: TextChunk;
  concepts: ExtractedEntity[];
  relationships: ExtractedEntity[];
  errors?: string[];
}

/**
 * Confidence score breakdown for an extracted entity.
 * Shows which factors contributed to the final score.
 */
export interface ConfidenceScores {
  /** Raw LLM self-report confidence (0–1) */
  llmConfidence: number;
  /** Score based on description quality (0–1) */
  completeness: number;
  /** Score based on type specificity (0–1) */
  specificity: number;
  /** Final weighted average */
  final: number;
}

/**
 * Result of running the entire ingestion pipeline on a document.
 */
export interface IngestionResult {
  source: string; // filename
  status: 'success' | 'partial' | 'failed';
  documentsCreated: number;
  chunksCreated: number;
  conceptsCreated: number;
  relationshipsCreated: number;
  evidenceCreated: number;
  errors: Array<{ chunk?: string; message: string }>;
}
