# Model Context Protocol (MCP)

Notes on the Model Context Protocol, its architecture, and how it enables AI tool integration.

## What is MCP?

The Model Context Protocol (MCP) is an open protocol developed by Anthropic that standardises how AI applications communicate with external tools and data sources. It defines a client-server architecture where:

- **MCP clients** (Claude Desktop, Open WebUI, Cursor) connect to MCP servers
- **MCP servers** expose tools, resources, and prompts
- Communication uses JSON-RPC 2.0 over standard transports (stdio, HTTP+SSE)

## Core concepts

### Tools

Tools are functions that an AI model can invoke. Each tool has:

- A name
- A JSON Schema input definition
- A handler that executes the function and returns a result

Example tools: `search_knowledge`, `explain_concept`, `ingest_note`.

### Resources

Resources are data that an MCP server exposes for the client to read. Unlike tools, resources are passive — they don't execute logic.

### Prompts

Prompts are reusable templates that MCP servers can provide to clients.

## MCP and knowledge graphs

MCP is a natural fit for a knowledge graph system:

- Tools like `search_knowledge` can traverse the graph and return structured context
- The graph provides grounded, traceable answers rather than hallucinated responses
- `explain_concept` returns both the concept and its evidence provenance

## Relationship to RAG

MCP and RAG (Retrieval Augmented Generation) are complementary patterns:

| Aspect         | RAG                    | MCP + Knowledge Graph        |
| -------------- | ---------------------- | ---------------------------- |
| Retrieval unit | Document chunks        | Concepts + relationships     |
| Structure      | Flat similarity search | Typed graph traversal        |
| Provenance     | Source document        | Evidence records per concept |
| Interface      | Internal pipeline      | Standardised protocol        |

In Lacewing, MCP exposes the knowledge graph as structured tools. The graph acts as the retrieval layer, replacing or augmenting vector search.
