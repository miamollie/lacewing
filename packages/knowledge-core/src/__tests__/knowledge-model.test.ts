import { describe, it, expect } from 'vitest';
import type { Concept, Relationship, Evidence, KnowledgeStatus } from '../types.js';
import { normaliseName, findConceptByName, buildGraph, averageConfidence } from '../graph.js';

// ---------------------------------------------------------------------------
// Type contract tests
// These tests document and enforce the intended semantics of the model.
// ---------------------------------------------------------------------------

describe('Concept — confidence and status are orthogonal', () => {
  it('allows proposed status with high confidence', () => {
    const concept: Concept = {
      id: 'c1',
      name: 'MCP',
      type: 'protocol',
      description: 'Model Context Protocol — a protocol for AI tool integration',
      confidence: 0.95, // LLM is very sure
      status: 'proposed', // human has not yet reviewed
      createdAt: new Date(),
    };
    expect(concept.confidence).toBe(0.95);
    expect(concept.status).toBe('proposed');
  });

  it('allows accepted status with low confidence', () => {
    const concept: Concept = {
      id: 'c2',
      name: 'Speculative link',
      type: 'hypothesis',
      description: 'A deliberately speculative concept approved by a human reviewer',
      confidence: 0.2, // weak evidence
      status: 'accepted', // human approved despite low confidence
      createdAt: new Date(),
    };
    expect(concept.confidence).toBe(0.2);
    expect(concept.status).toBe('accepted');
  });

  it('retains confidence after rejection', () => {
    const concept: Concept = {
      id: 'c3',
      name: 'Out of scope concept',
      type: 'tool',
      description: 'Correctly extracted but out of scope for this knowledge base',
      confidence: 0.88,
      status: 'rejected', // rejected for governance reasons, not epistemic ones
      createdAt: new Date(),
    };
    expect(concept.confidence).toBe(0.88);
    expect(concept.status).toBe('rejected');
  });
});

describe('KnowledgeStatus — valid values', () => {
  const validStatuses: KnowledgeStatus[] = ['proposed', 'accepted', 'rejected'];

  it.each(validStatuses)('accepts "%s" as a valid status', (status) => {
    expect(['proposed', 'accepted', 'rejected']).toContain(status);
  });
});

describe('Evidence — provenance model', () => {
  it('links to a concept via polymorphic entity reference', () => {
    const evidence: Evidence = {
      id: 'e1',
      entityType: 'concept',
      entityId: 'c1',
      sourceDocumentId: 'doc1',
      sourceChunkId: 'chunk1',
      extractionMethod: 'llama3-structured-output',
      extractedAt: new Date(),
      rawExtraction: { concepts: [{ name: 'MCP', confidence: 0.95 }] },
    };
    expect(evidence.entityType).toBe('concept');
    expect(evidence.entityId).toBe('c1');
    expect(evidence.extractionMethod).toBe('llama3-structured-output');
  });

  it('links to a relationship via polymorphic entity reference', () => {
    const evidence: Evidence = {
      id: 'e2',
      entityType: 'relationship',
      entityId: 'r1',
      sourceDocumentId: 'doc1',
      sourceChunkId: 'chunk1',
      extractionMethod: 'llama3-structured-output',
      extractedAt: new Date(),
      rawExtraction: { relationships: [{ source: 'MCP', target: 'tools', relation: 'exposes' }] },
    };
    expect(evidence.entityType).toBe('relationship');
  });

  it('allows null sourceChunkId for document-level evidence', () => {
    const evidence: Evidence = {
      id: 'e3',
      entityType: 'concept',
      entityId: 'c1',
      sourceDocumentId: 'doc1',
      sourceChunkId: null,
      extractionMethod: 'manual',
      extractedAt: new Date(),
      rawExtraction: null,
    };
    expect(evidence.sourceChunkId).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Graph utility tests
// ---------------------------------------------------------------------------

describe('normaliseName', () => {
  it('lowercases and trims', () => {
    expect(normaliseName('  MCP  ')).toBe('mcp');
    expect(normaliseName('Model Context Protocol')).toBe('model context protocol');
  });

  it('treats same-cased names as equal', () => {
    expect(normaliseName('RAG')).toBe(normaliseName('rag'));
  });
});

describe('findConceptByName', () => {
  const concepts: Concept[] = [
    {
      id: 'c1',
      name: 'MCP',
      type: 'protocol',
      description: '',
      confidence: 0.9,
      status: 'accepted',
      createdAt: new Date(),
    },
    {
      id: 'c2',
      name: 'RAG',
      type: 'pattern',
      description: '',
      confidence: 0.85,
      status: 'accepted',
      createdAt: new Date(),
    },
  ];

  it('finds a concept by exact name', () => {
    expect(findConceptByName(concepts, 'MCP')).toBeDefined();
    expect(findConceptByName(concepts, 'MCP')?.id).toBe('c1');
  });

  it('finds a concept case-insensitively', () => {
    expect(findConceptByName(concepts, 'mcp')).toBeDefined();
    expect(findConceptByName(concepts, 'mcp')?.id).toBe('c1');
  });

  it('returns undefined when not found', () => {
    expect(findConceptByName(concepts, 'pgvector')).toBeUndefined();
  });
});

describe('buildGraph', () => {
  const concepts: Concept[] = [
    {
      id: 'c1',
      name: 'MCP',
      type: 'protocol',
      description: '',
      confidence: 0.9,
      status: 'accepted',
      createdAt: new Date(),
    },
    {
      id: 'c2',
      name: 'Tools',
      type: 'concept',
      description: '',
      confidence: 0.8,
      status: 'accepted',
      createdAt: new Date(),
    },
  ];

  const relationships: Relationship[] = [
    {
      id: 'r1',
      sourceConceptId: 'c1',
      targetConceptId: 'c2',
      relationshipType: 'exposes',
      confidence: 0.85,
      status: 'accepted',
      createdAt: new Date(),
    },
  ];

  it('maps concepts to graph nodes', () => {
    const graph = buildGraph(concepts, relationships);
    expect(graph.nodes).toHaveLength(2);
    expect(graph.nodes[0]).toMatchObject({ id: 'c1', type: 'concept' });
  });

  it('maps relationships to graph edges with label', () => {
    const graph = buildGraph(concepts, relationships);
    expect(graph.edges).toHaveLength(1);
    expect(graph.edges[0]).toMatchObject({
      id: 'r1',
      source: 'c1',
      target: 'c2',
      label: 'exposes',
    });
  });

  it('defaults to accepted view', () => {
    const graph = buildGraph(concepts, relationships);
    expect(graph.view).toBe('accepted');
  });

  it('accepts working view', () => {
    const graph = buildGraph(concepts, relationships, 'working');
    expect(graph.view).toBe('working');
  });
});

describe('averageConfidence', () => {
  it('returns the average of provided scores', () => {
    expect(averageConfidence([0.8, 0.6, 1.0])).toBeCloseTo(0.8);
  });

  it('returns 0 for an empty array', () => {
    expect(averageConfidence([])).toBe(0);
  });

  it('clamps the result to [0, 1]', () => {
    expect(averageConfidence([1.5, 2.0])).toBe(1);
  });
});
