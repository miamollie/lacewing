/** Governance workflow state — set by humans during review */
export type KnowledgeStatus = 'proposed' | 'accepted' | 'rejected';

/** The types of entities that can have evidence records attached */
export type EntityType = 'concept' | 'relationship';

/** Supported projection output types */
export type ProjectionType = 'documentation' | 'quiz' | 'summary' | 'learning-path';

/**
 * Which view of the knowledge graph to return.
 * - accepted: stable, validated knowledge (status = accepted only)
 * - working: all entities including proposed, for the review workflow
 */
export type GraphView = 'accepted' | 'working';

// ---------------------------------------------------------------------------
// Core entities
// ---------------------------------------------------------------------------

/** An ingested source document. Never modified after ingestion. */
export interface Document {
  id: string;
  title: string;
  content: string;
  /** Original source path or URL */
  source: string;
  createdAt: Date;
}

/** A text segment produced by the chunker. The unit of LLM extraction. */
export interface Chunk {
  id: string;
  documentId: string;
  content: string;
  /** Position and other chunking metadata */
  metadata: Record<string, unknown>;
  createdAt: Date;
}

/**
 * A named concept extracted from source material. A node in the knowledge graph.
 *
 * ## Confidence vs Status
 *
 * These fields are **orthogonal** and must never be conflated:
 *
 * | Field        | Meaning                                          | Set by                   |
 * |--------------|--------------------------------------------------|--------------------------|
 * | `confidence` | Epistemic certainty (0–1), grounded in evidence  | Confidence estimator     |
 * | `status`     | Governance workflow state                        | Humans during review     |
 *
 * A concept can be `proposed` with `confidence: 0.95` (LLM is very sure; human has not reviewed)
 * or `accepted` with `confidence: 0.2` (human deliberately approved a speculative link).
 */
export interface Concept {
  id: string;
  name: string;
  /** Category e.g. "protocol", "tool", "pattern", "organisation" */
  type: string;
  description: string;
  /**
   * Epistemic certainty (0–1). Produced by the confidence estimator and grounded
   * in evidence records. Independent of `status`.
   */
  confidence: number;
  /**
   * Governance workflow state. Set by humans during review. Independent of `confidence`.
   */
  status: KnowledgeStatus;
  createdAt: Date;
}

/**
 * A directed, typed connection between two concepts. An edge in the knowledge graph.
 *
 * `confidence` and `status` are orthogonal — see {@link Concept}.
 */
export interface Relationship {
  id: string;
  sourceConceptId: string;
  targetConceptId: string;
  /** Verb phrase e.g. "exposes", "extends", "depends on" */
  relationshipType: string;
  /** Epistemic certainty (0–1). Grounded in evidence records. Independent of `status`. */
  confidence: number;
  /** Governance workflow state. Set by humans. Independent of `confidence`. */
  status: KnowledgeStatus;
  createdAt: Date;
}

/**
 * A provenance record for a concept or relationship.
 *
 * Evidence is a first-class entity. Every `confidence` score must be grounded
 * in at least one evidence record. Evidence is never deleted — it forms a
 * permanent audit trail.
 */
export interface Evidence {
  id: string;
  /** Polymorphic reference to the concept or relationship this evidence supports */
  entityType: EntityType;
  entityId: string;
  sourceDocumentId: string;
  /** Null when evidence comes from document-level extraction (not chunk-level) */
  sourceChunkId: string | null;
  /** e.g. "llama3-structured-output", "manual" */
  extractionMethod: string;
  extractedAt: Date;
  /** The raw LLM output or manual input that produced this entity */
  rawExtraction: unknown;
}

// ---------------------------------------------------------------------------
// Graph shapes
// ---------------------------------------------------------------------------

/** A React Flow–compatible node wrapping a Concept */
export interface GraphNode {
  id: string;
  type: 'concept';
  data: Concept;
}

/** A React Flow–compatible edge wrapping a Relationship */
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label: string;
  data: Relationship;
}

/**
 * The knowledge graph in a given view.
 *
 * In the `accepted` view, all nodes and edges have `status = "accepted"`.
 * In the `working` view, proposed entities are included and identified by their `status` field.
 */
export interface KnowledgeGraph {
  view: GraphView;
  nodes: GraphNode[];
  edges: GraphEdge[];
}

// ---------------------------------------------------------------------------
// Projections
// ---------------------------------------------------------------------------

/** A generated output derived from the knowledge graph */
export interface Projection {
  type: ProjectionType;
  topic: string;
  content: string;
  generatedAt: Date;
}
