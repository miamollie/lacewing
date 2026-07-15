# Project: Local Knowledge Graph MCP Server - Codename Lacewing
Goal

Build a local-first MCP server that allows users to ingest personal notes, automatically construct a growing semantic knowledge graph, visualise relationships, and generate knowledge projections.

1. Repository Setup
Checklist
 Create TypeScript monorepo

Structure:

knowledge-system/

apps/
  mcp-server/
  web-ui/

packages/
  database/
  knowledge-core/
  ingestion/

docker-compose.yml
README.md
 Configure TypeScript
 Configure ESLint
 Configure npm scripts
 Add Docker support
2. Local Runtime
Docker Compose

Create:

docker-compose.yml

Services:

postgres
 └── pgvector extension

mcp-server

web-ui

Requirements:

 Entire system starts with:
docker compose up
 Data persists through volumes
3. Database Layer

Use PostgreSQL + pgvector.

Create schema.

Documents
documents

id UUID PRIMARY KEY

title TEXT

content TEXT

source TEXT

created_at TIMESTAMP
Concepts
concepts

id UUID

name TEXT

type TEXT

description TEXT

created_at TIMESTAMP
Relationships
relationships

id UUID

source_concept_id UUID

target_concept_id UUID

relationship_type TEXT

confidence FLOAT

created_at TIMESTAMP
Chunks
chunks

id UUID

document_id UUID

content TEXT

embedding VECTOR

metadata JSONB

Requirements:

 Database migrations
 Seed script
 Repository layer
4. Knowledge Ingestion Pipeline

Create ingestion module.

Input:

notes/example.md

Pipeline:

Markdown

 ↓

Chunk text

 ↓

Generate embeddings

 ↓

Extract concepts

 ↓

Extract relationships

 ↓

Persist graph

Implement:

Document ingestion
 Accept markdown text
 Store original document
 Split into chunks
Semantic extraction

Use LLM.

Prompt:

"Extract concepts and relationships from this text."

Return:

{
 concepts:[
   {
     name:"",
     type:"",
     description:""
   }
 ],
 relationships:[
   {
     source:"",
     target:"",
     relation:""
   }
 ]
}

Requirements:

 Deduplicate concepts
 Link to existing concepts
 Store extraction confidence
5. MCP Server

Implement MCP server.

Expose tools.

Tool: ingest_note

Input:

{
"title":"My MCP notes",
"content":"..."
}

Behaviour:

store document
extract knowledge
update graph
Tool: search_knowledge

Input:

query:string

Behaviour:

vector search
graph expansion
return context
Tool: explain_concept

Input:

concept:string

Returns:

Concept explanation

Related concepts

Sources
Tool: generate_projection

Input:

{
"type":"documentation",
"topic":"MCP"
}

Supported:

documentation
quiz
summary
learning-path
6. Knowledge Graph API

Create backend endpoints.

GET:

/graph

Returns:

{
nodes:[],
edges:[]
}

GET:

/concept/:id

Returns:

{
concept:{},
connections:[],
sources:[]
}
7. Graph UI

React application.

Use:

React
React Flow

Features:

Graph view
 Render nodes
 Render relationships
 Zoom/pan
 Search node
Node exploration

Click node:

Display:

Name

Description

Relationships

Sources

Created date

Confidence
Projection generation

From selected node:

Buttons:

Generate documentation

Generate quiz

Explain this concept

Show learning path
8. Chat Interface

Minimal chat UI.

Features:

 Connects only to MCP server
 Send questions
 Display generated responses
 Allow note ingestion

Example:

User:

"Add these notes about MCP"

Assistant:

Added:

3 concepts
5 relationships

New connections:

MCP → exposes → tools
MCP → exposes → resources
9. Provenance and Explainability

Every generated concept must retain:

source document

creation date

confidence

extraction method

Example:

OpenTelemetry Collector

Sources:
- observability.md
- conference-notes.md

Confidence:
0.86

Relationships:
- processes telemetry
- exports data
10. Demo Scenario

The repository must include:

Example knowledge set:

examples/

mcp.md

rag.md

documentation.md

green-software.md

Demo flow:

Run:
docker compose up
Import notes
View graph
Ask:
How does MCP relate to RAG?
Generate:
Create an engineering guide explaining MCP
Explicit non-goals

The implementation should NOT include:

cloud deployment
authentication
multi-user support
autonomous agents
external knowledge crawling
automatic fact verification
complex ontology reasoning
Definition of Done

The MVP is complete when:

A user can take a folder of personal notes, ingest them locally, see the concepts and relationships emerge as a graph, and generate useful artefacts from that graph through MCP-powered interaction.


# Evaluation system considerations

Knowledge Evaluation and Trust Layer
Goal

Implement an evaluation framework that treats knowledge extraction, graph construction, retrieval, and generated projections as transformations that must be measurable, traceable, and reviewable.

The system must not assume generated knowledge is correct. Every derived concept, relationship, and projection should preserve provenance and expose confidence.

1. Create Evaluation Package

Create:

packages/
  evals/

Responsibilities:

define evaluation schemas
run knowledge quality checks
compare expected vs generated knowledge structures
produce evaluation reports

Requirements:

 Add independent eval package
 Make evals runnable locally
 Add CLI command:
npm run evals
2. Add Knowledge Provenance Model

Extend knowledge entities to track origin and derivation.

Every generated:

concept
relationship
projection

must store:

{
  sourceType:
    "user_note" |
    "external_source" |
    "llm_extraction" |
    "llm_generation",

  sourceReference: string,

  confidence: number,

  createdAt: Date,

  extractionMethod: string
}

Requirements:

 Every graph node has provenance
 Every graph edge has provenance
 Every generated artefact can trace back to source knowledge
 UI can display provenance
3. Introduce Knowledge Status

Add explicit distinction between types of knowledge.

Create enum:

KnowledgeStatus =
  | "observation"
  | "source_claim"
  | "inference"
  | "hypothesis"
  | "verified"

Requirements:

 Concepts and relationships have status
 LLM extraction defaults to inference
 User-confirmed knowledge can become verified
 Generated projections must communicate uncertainty
4. Implement Extraction Evaluations

Create tests that validate semantic extraction.

Example:

Input:

MCP servers expose tools and resources.

Expected:

concepts:
  - MCP
  - tools
  - resources

relationships:
  - source: MCP
    relation: exposes
    target: tools

  - source: MCP
    relation: exposes
    target: resources

Requirements:

 Support YAML/JSON knowledge assertions
 Validate extracted concepts
 Validate extracted relationships
 Report missing concepts
 Report unexpected concepts
5. Implement Graph Quality Evaluations

Add graph assertions.

Example:

assertions:

  concept_exists:
    name: MCP

  relationship_exists:
    source: MCP
    relation: exposes
    target: Tool

  relationship_not_exists:
    source: MCP
    relation: replaces
    target: API

Requirements:

 Validate graph structure
 Detect incorrect relationships
 Detect duplicate concepts
 Detect orphan concepts
 Produce human-readable reports
6. Implement Provenance Evaluations

Ensure all knowledge can answer:

"Why does this exist?"

Requirements:

 Fail evaluation if a node has no source
 Fail evaluation if an edge has no source
 Include source references in reports
 Include confidence values

Example failure:

FAILED:

Relationship:
MCP -> replaces -> APIs

Reason:
No source evidence found
7. Implement Projection Evaluations

Evaluate generated outputs.

Supported projections:

documentation page
explanation
quiz

Requirements:

For documentation:

 Generated content references graph-backed concepts
 No unsupported claims
 Required template sections exist

For quizzes:

 Questions are answerable from graph knowledge
 Answers reference source concepts
 Difficulty can be specified
8. Add Knowledge Regression Tests

Create a fixture knowledge base:

packages/evals/fixtures/

mcp.md
rag.md
observability.md

Add expected graph:

fixtures/
  expected-graph.yaml

Example:

nodes:
  - MCP
  - Tool
  - Resource

edges:
  - MCP exposes Tool
  - MCP exposes Resource

Requirements:

 Run ingestion against fixtures
 Compare generated graph
 Detect regressions when prompts/models change
9. Add Confidence Calibration

Implement confidence tracking.

Requirements:

 Store confidence on extracted relationships
 Allow filtering graph by confidence
 Display confidence in UI
 Include confidence in MCP responses

Example:

OpenTelemetry Collector
Relationship:
processes telemetry

Confidence:
0.82

Evidence:
3 sources
10. Add Human Review Workflow (MVP)

Generated graph changes should be reviewable.

Requirements:

 Mark new concepts/relationships as pending
 Allow approve/reject
 Record reviewer action
 Approved knowledge becomes higher confidence

Example:

Proposed relationship:

Collector
  transforms
Telemetry

Evidence:
otel-notes.md

Confidence:
0.76

[Approve] [Reject]
11. Evaluation Output

Generate a report:

Example:

Knowledge Evaluation Report

Documents processed:
24

Concepts:
143

Relationships:
312


Extraction quality:

Concept precision:
92%

Relationship precision:
84%


Issues:

⚠ 5 unsupported relationships
⚠ 3 duplicate concepts
⚠ 8 low confidence nodes
Definition of Done

The system is complete when:

Every piece of generated knowledge can be traced back to evidence, evaluated for correctness, and reviewed before becoming trusted knowledge.

The evaluation layer should be implemented independently from the LLM provider so that prompts, models, or extraction strategies can change without losing the ability to measure knowledge quality.