# Documentation as Code

Notes on treating documentation as a first-class engineering artifact, co-located with the code it describes.

## What is docs-as-code?

Docs-as-code is the practice of applying software engineering principles to documentation:

- Documentation lives in the same repository as the code
- Docs are versioned alongside code changes
- Pull requests review docs and code together
- CI/CD builds and validates the documentation
- The same tools (editors, diff, search) work for both

## Why docs-as-code for Lacewing?

Lacewing's architecture creates a natural docs-as-code structure:

- TypeScript types in `packages/knowledge-core` are the canonical definition of the knowledge model
- The Drizzle schema in `packages/database` is the source of truth for the database reference
- JSDoc on MCP tools generates the MCP tools reference
- `examples/` files are both test fixtures and docsite examples
- The demo scenario is both an E2E integration test and the Quick Start guide

If the code changes and the docs don't, CI fails.

## Key patterns

### Design docs before implementation

Documents in `docs/design/` describe intent and rationale before a phase begins. They are validated as implementation proceeds. This is the "docs as spec" pattern.

### Living reference docs

Reference pages (MCP tools, Graph API, database schema) are generated from or tightly coupled to the source code. A schema change triggers a docsite update.

### Example-driven documentation

The `examples/` directory contains real knowledge files used for:

1. The seed script (populates the database for demos)
2. Integration test fixtures (validates the ingestion pipeline)
3. Docsite code examples (illustrates what input looks like)

### Testable documentation

The Quick Start guide steps are mirrored by an E2E integration test. If the steps break, the test fails.
