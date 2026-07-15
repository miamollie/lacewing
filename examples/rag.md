# Retrieval Augmented Generation (RAG)

Notes on RAG, its patterns, limitations, and how it relates to knowledge graphs.

## What is RAG?

Retrieval Augmented Generation (RAG) is a pattern for improving language model outputs by retrieving relevant context from a knowledge base before generating a response.

The basic pipeline:

1. Embed the user query as a vector
2. Search a vector store for similar document chunks
3. Inject retrieved chunks into the model's context window
4. Generate a response grounded in the retrieved text

## Why RAG?

Language models have a fixed context window and a training cutoff. RAG addresses both:

- **Knowledge cutoff**: the retrieval store can be updated continuously
- **Context limitation**: only the most relevant chunks are injected, not the entire corpus
- **Hallucination reduction**: grounding responses in retrieved text reduces fabrication

## Limitations of naive RAG

- **Flat retrieval**: vector similarity returns chunks, not structured knowledge
- **No relationship traversal**: if the answer requires connecting concepts across documents, naive RAG misses it
- **Opaque provenance**: the model receives text but the reasoning chain is hard to audit
- **Chunking sensitivity**: answer quality depends heavily on chunk size and overlap

## RAG and knowledge graphs

Knowledge graph–augmented retrieval addresses several RAG limitations:

- Concepts and relationships are explicitly typed and named
- Graph traversal can follow multi-hop connections
- Evidence records provide fine-grained provenance
- The graph is human-governable — entities can be reviewed and rejected

This is sometimes called "GraphRAG" or "knowledge graph RAG".

## Embeddings in Lacewing

Lacewing's MVP uses graph traversal and name matching rather than vector embeddings. Embeddings (via Ollama's `nomic-embed-text` model) are planned for post-MVP to enable semantic similarity search.
