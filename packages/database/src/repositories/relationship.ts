import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { relationships } from '../schema.js';
import type { Relationship, KnowledgeStatus } from '@lacewing/knowledge-core';

function toModel(row: typeof relationships.$inferSelect): Relationship {
  return {
    id: row.id,
    sourceConceptId: row.sourceConceptId,
    targetConceptId: row.targetConceptId,
    relationshipType: row.relationshipType,
    confidence: row.confidence,
    status: row.status as KnowledgeStatus,
    createdAt: row.createdAt,
  };
}

export function createRelationshipRepo(db: Db) {
  return {
    async findById(id: string): Promise<Relationship | undefined> {
      const rows = await db.select().from(relationships).where(eq(relationships.id, id));
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async findAll(status?: KnowledgeStatus): Promise<Relationship[]> {
      const rows = status
        ? await db.select().from(relationships).where(eq(relationships.status, status))
        : await db.select().from(relationships);
      return rows.map(toModel);
    },

    async findByConceptId(conceptId: string): Promise<Relationship[]> {
      const rows = await db.select().from(relationships);
      return rows
        .filter((r) => r.sourceConceptId === conceptId || r.targetConceptId === conceptId)
        .map(toModel);
    },

    async create(data: Omit<Relationship, 'id' | 'createdAt'>): Promise<Relationship> {
      const rows = await db
        .insert(relationships)
        .values({
          sourceConceptId: data.sourceConceptId,
          targetConceptId: data.targetConceptId,
          relationshipType: data.relationshipType,
          confidence: data.confidence,
          status: data.status,
        })
        .returning();
      return toModel(rows[0]!);
    },

    async updateStatus(id: string, status: KnowledgeStatus): Promise<Relationship | undefined> {
      const rows = await db
        .update(relationships)
        .set({ status })
        .where(eq(relationships.id, id))
        .returning();
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async findProposed(): Promise<Relationship[]> {
      return this.findAll('proposed');
    },

    async findAccepted(): Promise<Relationship[]> {
      return this.findAll('accepted');
    },
  };
}

export type RelationshipRepo = ReturnType<typeof createRelationshipRepo>;
