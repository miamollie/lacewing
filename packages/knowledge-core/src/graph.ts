/**
 * Graph utility functions for the knowledge model.
 */

import type { Concept, KnowledgeGraph, GraphNode, GraphEdge, Relationship } from './types.js';

/**
 * Normalise a concept name for deduplication.
 * Two concepts with the same normalised name are considered the same concept.
 */
export function normaliseName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Find an existing concept in a list by normalised name.
 * Returns the concept if found, or undefined.
 */
export function findConceptByName(concepts: Concept[], name: string): Concept | undefined {
  const normalised = normaliseName(name);
  return concepts.find((c) => normaliseName(c.name) === normalised);
}

/**
 * Build a KnowledgeGraph from raw concepts and relationships.
 * Transforms domain entities into the React Flow–compatible node/edge shape.
 */
export function buildGraph(
  concepts: Concept[],
  relationships: Relationship[],
  view: KnowledgeGraph['view'] = 'accepted',
): KnowledgeGraph {
  const nodes: GraphNode[] = concepts.map((concept) => ({
    id: concept.id,
    type: 'concept',
    data: concept,
  }));

  const edges: GraphEdge[] = relationships.map((rel) => ({
    id: rel.id,
    source: rel.sourceConceptId,
    target: rel.targetConceptId,
    label: rel.relationshipType,
    data: rel,
  }));

  return { view, nodes, edges };
}

/**
 * Compute a weighted average confidence score from an array of individual scores.
 * Returns 0 if the array is empty.
 */
export function averageConfidence(scores: number[]): number {
  if (scores.length === 0) return 0;
  const sum = scores.reduce((acc, s) => acc + s, 0);
  return Math.min(1, Math.max(0, sum / scores.length));
}
