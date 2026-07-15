# Architecture Decision Records

> Decisions are recorded here as they are made. Each entry captures context, the decision, and the rationale. Superseded decisions are marked but not deleted.

---

## ADR-001: Semantic graph first; pgvector deferred

**Date**: 2026-07-15
**Status**: Accepted

### Context

Lacewing's principles emphasise that knowledge is more than text, and that relationships and provenance matter. Vector search treats documents as bags of tokens; graph traversal preserves typed relationships between named concepts.

### Decision

The MVP uses a relational graph (PostgreSQL without pgvector) for all search and navigation. Queries traverse named concept links. Vector embeddings and similarity search are deferred to post-MVP.

### Rationale

- Forces the data model to be explicit about relationships — concepts must be named and typed, not just embedded.
- Keeps the schema simple and the infrastructure lightweight for the initial prototype.
- Avoids premature optimisation: graph traversal is sufficient for a knowledge set of hundreds to low thousands of concepts.
- pgvector can be added to the same PostgreSQL instance later without schema migration of core tables.

---

## ADR-002: Evidence is a first-class entity

**Date**: 2026-07-15
**Status**: Accepted

### Context

The project principle "Trust is observable" requires that every piece of generated knowledge be traceable to its sources. This could be implemented as a simple `source_document_id` foreign key on concepts, but that loses extraction context.

### Decision

Evidence is a separate table with a polymorphic reference (`entity_type + entity_id`) to concepts or relationships. It stores the source document, chunk, extraction method, timestamp, and the raw LLM output.

### Rationale

- A concept can have multiple evidence records from multiple documents or extraction passes.
- The raw LLM output is retained, enabling future audit, debugging, and calibration.
- Confidence scoring is grounded in evidence records, not free-floating scalars.
- The evidence model enables future features: surfacing conflicting evidence, re-evaluating confidence as new documents are ingested.

---

## ADR-003: Confidence and status are orthogonal fields

**Date**: 2026-07-15
**Status**: Accepted

### Context

Initial design considered a single `confidence` field that doubled as a governance signal. This was rejected.

### Decision

`confidence: float` (epistemic certainty, set by the confidence estimator) and `status: proposed | accepted | rejected` (governance state, set by humans) are separate fields.

### Rationale

- Conflating epistemic and governance concerns breaks the ability to reason about each independently.
- A human must be able to accept a low-confidence speculative link (e.g. an interesting hypothesis worth tracking) or reject a high-confidence one (e.g. a correctly extracted but out-of-scope concept).
- The separation also makes the UI clearer: confidence is displayed as a numeric score, status as a workflow badge.

---

## ADR-004: Chat UI excluded from MVP

**Date**: 2026-07-15
**Status**: Accepted

### Context

The roadmap included a chat interface that connects to the MCP server. The MCP server is a standard protocol endpoint.

### Decision

No chat UI is built as part of this project. The MCP server is the interface boundary. Users connect their own client (Claude Desktop, Open WebUI, Cursor, etc.).

### Rationale

- The graph UI is the primary human-in-the-loop interface for governance (review, accept, reject).
- Building a chat UI duplicates functionality that existing MCP clients already provide, better.
- Keeping the project focused on the knowledge graph and governance model is more valuable.
- Any MCP-compatible client connects immediately with no additional work.

---

## ADR-005: Ollama only; no cloud LLM

**Date**: 2026-07-15
**Status**: Accepted

### Context

The project is explicitly local-first with no cloud dependencies.

### Decision

Extraction and (future) embedding use Ollama only. Model names are configurable via `OLLAMA_MODEL` and `OLLAMA_EMBED_MODEL` environment variables.

### Rationale

- Consistent with the project's local-first principle.
- No API keys, no data leaving the machine, no costs.
- Ollama supports the structured output capabilities needed for the extraction prompt.

---

## ADR-006: Drizzle ORM for the database layer

**Date**: 2026-07-15
**Status**: Accepted

### Decision

Use Drizzle ORM with `drizzle-kit` for schema management.

### Rationale

- Schema is defined in TypeScript — the schema file is the living source of truth for both runtime queries and the docsite's database reference page.
- `drizzle-kit` generates SQL migrations from the schema, keeping schema and migrations in sync.
- Drizzle's query builder is type-safe without requiring a heavy ORM abstraction.
- Lightweight; no daemon process or code generation step required.

---

## ADR-007: Working graph uses same data store as accepted graph

**Date**: 2026-07-15
**Status**: Accepted

### Decision

The accepted and working graph views are served from the same PostgreSQL tables using query filters (`WHERE status = 'accepted'` vs no filter). There is no separate "staging" database or table.

### Rationale

- A separate data store would require synchronisation logic and introduce consistency risks.
- The `status` field is already the source of truth; filtering on it is a natural, cheap operation.
- The working graph view is primarily for read-only preview before approval, not a separate editing environment.
