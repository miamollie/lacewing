# Lacewing

A local-first knowledge system that transforms notes into an evolving semantic graph.

Lacewing explores how AI-assisted documentation and learning can be built on top of a connected knowledge model rather than a collection of isolated documents.

## What it does

- Ingest notes and documents
- Extract concepts and relationships
- Build an evolving knowledge graph
- Explore knowledge visually
- Query knowledge through MCP
- Generate projections such as:
  - documentation
  - explanations
  - learning exercises

## Architecture

Ingest ← Notes, webpage, chat input
↓
Extract
↓
Evaluate ← important!
↓
Approve ← human in the loop
↓
Graph
↓
Projections ← UI

## Principles

**Knowledge is more than text**  
Lacewing preserves concepts, relationships, provenance, and confidence — not just document chunks.

**Trust is observable**  
Generated knowledge should be traceable back to its sources and evaluated for quality.

**Human knowledge evolves**  
The system is designed to grow alongside the knowledge it represents.

## Stack

- TypeScript / Node.js
- PostgreSQL + pgvector
- MCP
- React graph visualisation
- Docker Compose

Runs locally with no cloud dependencies.

## Status

Early prototype / exploration.

This project is an experiment in knowledge graphs, RAG, MCP, and AI-assisted documentation workflows.
