import { eq, and } from 'drizzle-orm';
import type { Db } from '../client.js';
import { concepts } from '../schema.js';
import type { Concept, KnowledgeStatus } from '@lacewing/knowledge-core';

function toModel(row: typeof concepts.$inferSelect): Concept {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    description: row.description,
    confidence: row.confidence,
    status: row.status as KnowledgeStatus,
    createdAt: row.createdAt,
  };
}

export function createConceptRepo(db: Db) {
  return {
    async findById(id: string): Promise<Concept | undefined> {
      const rows = await db.select().from(concepts).where(eq(concepts.id, id));
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async findByName(name: string): Promise<Concept | undefined> {
      const normalised = name.trim().toLowerCase();
      const rows = await db.select().from(concepts);
      return rows.find((r) => r.name.trim().toLowerCase() === normalised)
        ? toModel(rows.find((r) => r.name.trim().toLowerCase() === normalised)!)
        : undefined;
    },

    async findAll(status?: KnowledgeStatus): Promise<Concept[]> {
      const rows = status
        ? await db.select().from(concepts).where(eq(concepts.status, status))
        : await db.select().from(concepts);
      return rows.map(toModel);
    },

    async create(data: Omit<Concept, 'id' | 'createdAt'>): Promise<Concept> {
      const rows = await db
        .insert(concepts)
        .values({
          name: data.name,
          type: data.type,
          description: data.description,
          confidence: data.confidence,
          status: data.status,
        })
        .returning();
      return toModel(rows[0]!);
    },

    async updateStatus(id: string, status: KnowledgeStatus): Promise<Concept | undefined> {
      const rows = await db.update(concepts).set({ status }).where(eq(concepts.id, id)).returning();
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async updateConfidence(id: string, confidence: number): Promise<Concept | undefined> {
      const rows = await db
        .update(concepts)
        .set({ confidence })
        .where(eq(concepts.id, id))
        .returning();
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async findProposed(): Promise<Concept[]> {
      return this.findAll('proposed');
    },

    async findAccepted(): Promise<Concept[]> {
      return this.findAll('accepted');
    },
  };
}

export type ConceptRepo = ReturnType<typeof createConceptRepo>;
