/**
 * Graph API Server
 * REST endpoints for querying and updating the knowledge graph.
 */

import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { createDb } from '@lacewing/database';
import { createRepos } from '@lacewing/database';
import { buildGraph, findConceptByName } from '@lacewing/knowledge-core';
import type { KnowledgeStatus } from '@lacewing/knowledge-core';

// ============================================================================
// ERROR TYPES & MIDDLEWARE
// ============================================================================

export interface ErrorResponse {
  error: string;
  code: string;
  status: number;
}

class ApiError extends Error {
  constructor(
    public code: string,
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

// ============================================================================
// SERVER SETUP
// ============================================================================

const PORT = process.env.PORT || 5000;
const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://lacewing:lacewing@localhost:5432/lacewing';

export const app = express();

// Middleware
app.use(cors({ origin: 'localhost:3000' }));
app.use(express.json());

// ============================================================================
// DATABASE INITIALIZATION
// ============================================================================

let db: ReturnType<typeof createDb>;
let repos: ReturnType<typeof createRepos>;

// Initialize database on startup
try {
  db = createDb(DATABASE_URL);
  repos = createRepos(db);
} catch (error) {
  console.error('Failed to initialize database:', error);
  process.exit(1);
}

// ============================================================================
// ENDPOINTS: GRAPH
// ============================================================================

/**
 * GET /graph
 * Returns the knowledge graph filtered by view (default: accepted)
 */
app.get(
  '/graph',
  asyncHandler(async (req: Request, res: Response) => {
    const view = (req.query.view as string) || 'accepted';

    if (view !== 'accepted' && view !== 'working') {
      throw new ApiError('INVALID_VIEW', 400, 'View must be "accepted" or "working"');
    }

    const concepts = await repos.concepts.findAll(view === 'working' ? undefined : 'accepted');
    const relationships = await repos.relationships.findAll(view === 'working' ? undefined : 'accepted');

    const graph = buildGraph(concepts, relationships, view as 'accepted' | 'working');

    res.json({
      nodes: graph.nodes,
      edges: graph.edges,
      view,
      counts: {
        concepts: concepts.length,
        relationships: relationships.length,
      },
    });
  })
);

// ============================================================================
// ENDPOINTS: CONCEPTS
// ============================================================================

/**
 * GET /concept/:id
 * Get a single concept with its relationships and evidence
 */
app.get(
  '/concept/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      throw new ApiError('INVALID_ID', 400, 'Concept ID is required');
    }

    const concept = await repos.concepts.findById(id);
    if (!concept) {
      throw new ApiError('NOT_FOUND', 404, `Concept with ID ${id} not found`);
    }

    const incoming = (await repos.relationships.findAll()).filter(
      (r) => r.targetConceptId === id
    );
    const outgoing = (await repos.relationships.findAll()).filter(
      (r) => r.sourceConceptId === id
    );

    const evidence = await repos.evidence.findByEntityId(id);

    res.json({
      concept,
      incoming,
      outgoing,
      evidence,
    });
  })
);

/**
 * GET /concepts
 * List all concepts, optionally filtered by status
 */
app.get(
  '/concepts',
  asyncHandler(async (req: Request, res: Response) => {
    const status = req.query.status as KnowledgeStatus | undefined;

    const concepts = await repos.concepts.findAll(status);

    res.json({
      concepts,
      total: concepts.length,
    });
  })
);

/**
 * PATCH /concept/:id/status
 * Update concept governance status
 */
app.patch(
  '/concept/:id/status',
  asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      throw new ApiError('INVALID_ID', 400, 'Concept ID is required');
    }

    const { status } = req.body;

    if (!status || !['proposed', 'accepted', 'rejected'].includes(status)) {
      throw new ApiError('INVALID_STATUS', 400, 'Status must be "proposed", "accepted", or "rejected"');
    }

    const concept = await repos.concepts.findById(id);
    if (!concept) {
      throw new ApiError('NOT_FOUND', 404, `Concept with ID ${id} not found`);
    }

    const updated = await repos.concepts.updateStatus(id, status);

    res.json({ concept: updated });
  })
);

// ============================================================================
// ENDPOINTS: RELATIONSHIPS
// ============================================================================

/**
 * GET /relationship/:id
 * Get a single relationship with source/target concepts and evidence
 */
app.get(
  '/relationship/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      throw new ApiError('INVALID_ID', 400, 'Relationship ID is required');
    }

    const relationship = await repos.relationships.findById(id);
    if (!relationship) {
      throw new ApiError('NOT_FOUND', 404, `Relationship with ID ${id} not found`);
    }

    const sourceConcept = await repos.concepts.findById(relationship.sourceConceptId);
    const targetConcept = await repos.concepts.findById(relationship.targetConceptId);
    const evidence = await repos.evidence.findByEntityId(id);

    res.json({
      relationship,
      sourceConcept,
      targetConcept,
      evidence,
    });
  })
);

/**
 * GET /relationships
 * List all relationships, optionally filtered by status
 */
app.get(
  '/relationships',
  asyncHandler(async (req: Request, res: Response) => {
    const status = req.query.status as KnowledgeStatus | undefined;

    const relationships = await repos.relationships.findAll(status);

    res.json({
      relationships,
      total: relationships.length,
    });
  })
);

/**
 * PATCH /relationship/:id/status
 * Update relationship governance status
 */
app.patch(
  '/relationship/:id/status',
  asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id;
    if (!id) {
      throw new ApiError('INVALID_ID', 400, 'Relationship ID is required');
    }

    const { status } = req.body;

    if (!status || !['proposed', 'accepted', 'rejected'].includes(status)) {
      throw new ApiError('INVALID_STATUS', 400, 'Status must be "proposed", "accepted", or "rejected"');
    }

    const relationship = await repos.relationships.findById(id);
    if (!relationship) {
      throw new ApiError('NOT_FOUND', 404, `Relationship with ID ${id} not found`);
    }

    const updated = await repos.relationships.updateStatus(id, status);

    res.json({ relationship: updated });
  })
);

// ============================================================================
// ENDPOINTS: REVIEW WORKFLOW
// ============================================================================

/**
 * GET /review
 * List all proposed entities awaiting review
 */
app.get(
  '/review',
  asyncHandler(async (req: Request, res: Response) => {
    const proposedConcepts = await repos.concepts.findProposed();
    const proposedRelationships = await repos.relationships.findProposed();

    res.json({
      proposed: {
        concepts: proposedConcepts,
        relationships: proposedRelationships,
      },
      total: proposedConcepts.length + proposedRelationships.length,
    });
  })
);

/**
 * POST /accept
 * Batch accept multiple concepts and/or relationships
 */
app.post(
  '/accept',
  asyncHandler(async (req: Request, res: Response) => {
    const { conceptIds = [], relationshipIds = [] } = req.body;

    let updated = 0;

    for (const id of conceptIds) {
      await repos.concepts.updateStatus(id, 'accepted');
      updated += 1;
    }

    for (const id of relationshipIds) {
      await repos.relationships.updateStatus(id, 'accepted');
      updated += 1;
    }

    res.json({ updated });
  })
);

/**
 * POST /reject
 * Batch reject multiple concepts and/or relationships
 */
app.post(
  '/reject',
  asyncHandler(async (req: Request, res: Response) => {
    const { conceptIds = [], relationshipIds = [] } = req.body;

    let updated = 0;

    for (const id of conceptIds) {
      await repos.concepts.updateStatus(id, 'rejected');
      updated += 1;
    }

    for (const id of relationshipIds) {
      await repos.relationships.updateStatus(id, 'rejected');
      updated += 1;
    }

    res.json({ updated });
  })
);

// ============================================================================
// ERROR HANDLING MIDDLEWARE
// ============================================================================

app.use((err: Error | ApiError, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) {
    return res.status(err.status).json({
      error: err.message,
      code: err.code,
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    code: 'INTERNAL_ERROR',
  });
});

// ============================================================================
// SERVER STARTUP
// ============================================================================

export function start(): Promise<void> {
  return new Promise((resolve) => {
    const server = app.listen(PORT, () => {
      console.log(`Graph API server listening on port ${PORT}`);
      resolve();
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down gracefully...');
      server.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });
  });
}

// Start server if this is the entry point
if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}
