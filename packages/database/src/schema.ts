import { pgTable, uuid, text, real, timestamp, jsonb } from 'drizzle-orm/pg-core';

/**
 * Source documents ingested into the system.
 * Never modified after ingestion — all derivative knowledge traces to documents.
 */
export const documents = pgTable('documents', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  source: text('source').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Text segments produced by the chunker.
 * The unit of LLM extraction.
 */
export const chunks = pgTable('chunks', {
  id: uuid('id').primaryKey().defaultRandom(),
  documentId: uuid('document_id')
    .references(() => documents.id, { onDelete: 'cascade' })
    .notNull(),
  content: text('content').notNull(),
  metadata: jsonb('metadata').$type<Record<string, unknown>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Named concepts extracted from source material. Nodes in the knowledge graph.
 *
 * `confidence` (epistemic certainty, set by confidence estimator) and
 * `status` (governance state, set by humans) are separate columns.
 * They are orthogonal — see docs/design/knowledge-model.md.
 */
export const concepts = pgTable('concepts', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  description: text('description').notNull().default(''),
  /** Epistemic certainty 0–1. Set by confidence estimator. Independent of status. */
  confidence: real('confidence').notNull().default(0),
  /** Governance state. Set by humans. Independent of confidence. */
  status: text('status', { enum: ['proposed', 'accepted', 'rejected'] })
    .notNull()
    .default('proposed'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Directed, typed connections between concepts. Edges in the knowledge graph.
 * `confidence` and `status` are orthogonal — see concepts table.
 */
export const relationships = pgTable('relationships', {
  id: uuid('id').primaryKey().defaultRandom(),
  sourceConceptId: uuid('source_concept_id')
    .references(() => concepts.id, { onDelete: 'cascade' })
    .notNull(),
  targetConceptId: uuid('target_concept_id')
    .references(() => concepts.id, { onDelete: 'cascade' })
    .notNull(),
  relationshipType: text('relationship_type').notNull(),
  /** Epistemic certainty 0–1. Set by confidence estimator. Independent of status. */
  confidence: real('confidence').notNull().default(0),
  /** Governance state. Set by humans. Independent of confidence. */
  status: text('status', { enum: ['proposed', 'accepted', 'rejected'] })
    .notNull()
    .default('proposed'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

/**
 * Provenance records for concepts and relationships.
 *
 * Evidence is first-class — every confidence score must be grounded in
 * at least one evidence record. Evidence is never deleted.
 * Uses a polymorphic reference (entity_type + entity_id).
 */
export const evidence = pgTable('evidence', {
  id: uuid('id').primaryKey().defaultRandom(),
  /** "concept" or "relationship" */
  entityType: text('entity_type', { enum: ['concept', 'relationship'] }).notNull(),
  /** UUID of the concept or relationship this evidence supports */
  entityId: uuid('entity_id').notNull(),
  sourceDocumentId: uuid('source_document_id')
    .references(() => documents.id, { onDelete: 'restrict' })
    .notNull(),
  /** Null when evidence is from document-level extraction (not chunk-level) */
  sourceChunkId: uuid('source_chunk_id').references(() => chunks.id, { onDelete: 'set null' }),
  /** e.g. "llama3-structured-output", "manual" */
  extractionMethod: text('extraction_method').notNull(),
  extractedAt: timestamp('extracted_at').defaultNow().notNull(),
  /** The verbatim LLM output or manual input that produced this entity */
  rawExtraction: jsonb('raw_extraction').notNull(),
});
