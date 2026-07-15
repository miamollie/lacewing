# Knowledge Model Design

> **Status**: Living document. Updated as implementation validates or revises these decisions.

## Overview

Lacewing represents knowledge as a **semantic graph** of concepts and relationships, extracted from source documents and governed by human review. This document defines the core model and the key distinctions that shape all implementation decisions.

---

## Entities

### Document

A source of raw knowledge — a markdown file, note, or webpage. Documents are the root provenance anchor for all extracted knowledge. They are never modified after ingestion; all derivative knowledge traces back to them.

### Chunk

A segment of a document produced during ingestion. Chunks are the unit of extraction — the LLM processes one chunk at a time. Chunks also serve as the fine-grained provenance anchor for evidence records.

### Concept

A named entity extracted from source material. Concepts are the nodes of the knowledge graph.

**Key fields:**

- `name` — canonical name (used for deduplication)
- `type` — category (e.g. `protocol`, `tool`, `pattern`, `organisation`)
- `description` — human-readable summary
- `confidence` — epistemic certainty (see below)
- `status` — governance state (see below)

### Relationship

A directed, typed connection between two concepts. Relationships are the edges of the knowledge graph.

**Key fields:**

- `sourceConceptId` / `targetConceptId`
- `relationshipType` — verb phrase (e.g. `"exposes"`, `"extends"`, `"depends on"`)
- `confidence` — epistemic certainty
- `status` — governance state

### Evidence

A provenance record attached to a concept or relationship. **Evidence is a first-class entity**, not metadata. Every confidence score must be grounded in at least one evidence record.

**Key fields:**

- `entityType` + `entityId` — polymorphic reference to concept or relationship
- `sourceDocumentId` / `sourceChunkId` — the exact source
- `extractionMethod` — e.g. `"llama3-structured-output"`, `"manual"`
- `rawExtraction` — the LLM's verbatim output that produced this entity

---

## The confidence / status distinction

This is the most important design decision in the model. **Confidence and status are orthogonal.**

| Field                                      | Meaning                                          | Set by               | When             |
| ------------------------------------------ | ------------------------------------------------ | -------------------- | ---------------- |
| `confidence: float (0–1)`                  | How well-supported is this claim by its evidence | Confidence estimator | During ingestion |
| `status: proposed \| accepted \| rejected` | Governance workflow state                        | Humans               | During review    |

### Why they must be separate

- A concept can be **proposed with high confidence**: the LLM is very certain, but no human has reviewed it yet.
- A concept can be **accepted with low confidence**: a human deliberately approved a speculative or uncertain connection.
- A rejected concept retains its confidence score — the rejection is a governance decision, not a factual one.

Conflating these two dimensions would destroy the ability to distinguish epistemic quality from governance state.

### Confidence scoring

Confidence is a float from 0 to 1. It is produced by the **confidence estimator** (see `confidence-estimator.md`) during ingestion and is grounded in the evidence records attached to the entity. Confidence can be updated if new evidence is added.

### Status lifecycle

```
               [ingestion]
                    │
                    ▼
               proposed ──────────────► rejected
                    │
                    ▼
               accepted
```

- All LLM-extracted entities start as `proposed`.
- Humans move them to `accepted` or `rejected` via the review workflow.
- `rejected` entities are retained (not deleted) for audit and learning purposes.
- Projections, MCP tool results, and the default graph view only include `accepted` entities.

---

## The accepted graph vs the working graph

The knowledge graph has two views, served by the same data store:

| View               | Contents                 | Use case                                                                         |
| ------------------ | ------------------------ | -------------------------------------------------------------------------------- |
| **Accepted graph** | `status = accepted` only | Stable, validated knowledge; used for MCP tools and projections                  |
| **Working graph**  | All statuses             | Review workflow; observe how proposed knowledge would integrate before approving |

The working graph allows users to see proposed concepts positioned in context — connected to their neighbouring accepted concepts — before making a governance decision. This spatial context is not available in a flat list.

---

## Deduplication strategy

Concepts are deduplicated by normalised name (lowercase, trimmed). Before creating a new concept, the ingestion pipeline checks for an existing concept with the same normalised name. If found, a new evidence record is attached to the existing concept rather than creating a duplicate. The existing confidence score is updated as a weighted average.

Relationships are deduplicated by `(sourceConceptId, targetConceptId, relationshipType)` tuple.

---

## What this model deliberately excludes (MVP)

- **Vector embeddings** — semantic similarity search via pgvector is deferred. MVP search uses concept name matching and graph traversal.
- **Multi-document merging** — concepts from different documents are linked by name deduplication only; no semantic merge in MVP.
- **Versioning** — concepts are updated in place; no history of changes in MVP.
