import { eq } from 'drizzle-orm';
import type { Db } from '../client.js';
import { documents } from '../schema.js';
import type { Document } from '@lacewing/knowledge-core';

function toModel(row: typeof documents.$inferSelect): Document {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    source: row.source,
    createdAt: row.createdAt,
  };
}

export function createDocumentRepo(db: Db) {
  return {
    async findById(id: string): Promise<Document | undefined> {
      const rows = await db.select().from(documents).where(eq(documents.id, id));
      return rows[0] ? toModel(rows[0]) : undefined;
    },

    async findAll(): Promise<Document[]> {
      const rows = await db.select().from(documents);
      return rows.map(toModel);
    },

    async create(data: Omit<Document, 'id' | 'createdAt'>): Promise<Document> {
      const rows = await db
        .insert(documents)
        .values({
          title: data.title,
          content: data.content,
          source: data.source,
        })
        .returning();
      return toModel(rows[0]!);
    },
  };
}

export type DocumentRepo = ReturnType<typeof createDocumentRepo>;
