/**
 * Repository for document chunks.
 * Chunks are text segments produced by the chunker — the unit of LLM extraction.
 */

import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { chunks } from '../schema.js';
import type { Chunk } from '@lacewing/knowledge-core';

export class ChunkRepo {
  constructor(private db: Db) {}

  /**
   * Find a chunk by ID.
   */
  async findById(id: string): Promise<Chunk | undefined> {
    const result = await this.db.query.chunks.findFirst({
      where: eq(chunks.id, id),
    });
    if (!result) return undefined;
    return {
      ...result,
      metadata: result.metadata || {},
    } as Chunk;
  }

  /**
   * Find all chunks for a document.
   */
  async findByDocumentId(documentId: string): Promise<Chunk[]> {
    const results = await this.db.query.chunks.findMany({
      where: eq(chunks.documentId, documentId),
    });
    return results.map((r) => ({
      ...r,
      metadata: r.metadata || {},
    })) as Chunk[];
  }

  /**
   * Find all chunks.
   */
  async findAll(): Promise<Chunk[]> {
    const results = await this.db.query.chunks.findMany();
    return results.map((r) => ({
      ...r,
      metadata: r.metadata || {},
    })) as Chunk[];
  }

  /**
   * Create a new chunk.
   */
  async create(data: Omit<Chunk, 'id' | 'createdAt'>): Promise<Chunk> {
    const result = await this.db.insert(chunks).values(data).returning();
    const chunk = result[0];
    if (!chunk) throw new Error('Failed to create chunk');
    return {
      ...chunk,
      metadata: chunk.metadata || {},
    } as Chunk;
  }

  /**
   * Update chunk metadata.
   */
  async updateMetadata(id: string, metadata: Record<string, unknown>): Promise<Chunk | undefined> {
    const result = await this.db
      .update(chunks)
      .set({ metadata })
      .where(eq(chunks.id, id))
      .returning();
    const chunk = result[0];
    if (!chunk) return undefined;
    return {
      ...chunk,
      metadata: chunk.metadata || {},
    } as Chunk;
  }
}

export function createChunkRepo(db: Db): ChunkRepo {
  return new ChunkRepo(db);
}
