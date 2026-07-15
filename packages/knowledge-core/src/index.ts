export type {
  KnowledgeStatus,
  EntityType,
  ProjectionType,
  GraphView,
  Document,
  Chunk,
  Concept,
  Relationship,
  Evidence,
  GraphNode,
  GraphEdge,
  KnowledgeGraph,
  Projection,
} from './types.js';

export { normaliseName, findConceptByName, buildGraph, averageConfidence } from './graph.js';
