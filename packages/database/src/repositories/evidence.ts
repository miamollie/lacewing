import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { evidence } from '../schema.js';
import type { Evidence, EntityType } from '@lacewing/knowledge-core';

function toModel(row: typeof evidence.$inferSelect): Evidence {
  return {
    id: row.id,
    entityType: row.entityType as EntityType,
    entityId: row.entityId,
    sourceDocumentId: row.sourceDocumentId,
    sourceChunkId: row.sourceChunkId ?? null,
    extractionMethod: row.extractionMethod,
    extractedAt: row.extractedAt,
    rawExtraction: row.rawExtraction,
  };
}

export function createEvidenceRepo(db: Db) {
  return {
    async findByEntityId(entityId: string): Promise<Evidence[]> {
      const rows = await db.select().from(evidence).where(eq(evidence.entityId, entityId));
      return rows.map(toModel);
    },

    async create(data: Omit<Evidence, 'id' | 'extractedAt'>): Promise<Evidence> {
      const rows = await db
        .insert(evidence)
        .values({
          entityType: data.entityType,
          entityId: data.entityId,
          sourceDocumentId: data.sourceDocumentId,
          sourceChunkId: data.sourceChunkId ?? undefined,
          extractionMethod: data.extractionMethod,
          rawExtraction: data.rawExtraction,
        })
        .returning();
      return toModel(rows[0]!);
    },
  };
}

export type EvidenceRepo = ReturnType<typeof createEvidenceRepo>;
