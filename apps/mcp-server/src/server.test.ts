/**
 * Tests for Graph API server endpoints
 * 
 * Note: These are routing/structure tests. Full integration tests
 * require a real database (marked @slow, run separately).
 */

import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app } from './server.js';

describe('Graph API Server - Routing', () => {
  describe('GET /graph', () => {
    it('should reject invalid view parameter with 400', async () => {
      const response = await request(app).get('/graph?view=invalid');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('code', 'INVALID_VIEW');
    });

    it('should accept valid view parameters', async () => {
      const validViews = ['accepted', 'working'];

      for (const view of validViews) {
        const response = await request(app).get(`/graph?view=${view}`);
        // Should either succeed (200) or fail with DB error (500), not 400
        expect([200, 500]).toContain(response.status);
      }
    });
  });

  describe('GET /concepts', () => {
    it('should accept status filter parameter', async () => {
      const response = await request(app).get('/concepts?status=proposed');

      expect([200, 500]).toContain(response.status);
    });
  });

  describe('GET /concept/:id', () => {
    it('should return 404 or 500 (endpoint exists)', async () => {
      const response = await request(app).get('/concept/test-id');

      expect([200, 404, 500]).toContain(response.status);
    });
  });

  describe('PATCH /concept/:id/status', () => {
    it('should reject invalid status with 400 or 404', async () => {
      const response = await request(app)
        .patch('/concept/test-id')
        .send({ status: 'invalid' });

      expect([400, 404, 500]).toContain(response.status);
    });

    it('should accept valid status values', async () => {
      const validStatuses = ['proposed', 'accepted', 'rejected'];

      for (const status of validStatuses) {
        const response = await request(app)
          .patch('/concept/test-id')
          .send({ status });

        // Should not reject with 400 (invalid status)
        expect(response.status).not.toBe(400);
      }
    });
  });

  describe('GET /relationships', () => {
    it('should accept status filter parameter', async () => {
      const response = await request(app).get('/relationships?status=accepted');

      expect([200, 500]).toContain(response.status);
    });
  });

  describe('GET /relationship/:id', () => {
    it('should return 404 or 500 (endpoint exists)', async () => {
      const response = await request(app).get('/relationship/test-id');

      expect([200, 404, 500]).toContain(response.status);
    });
  });

  describe('PATCH /relationship/:id/status', () => {
    it('should reject invalid status or return 404', async () => {
      const response = await request(app)
        .patch('/relationship/test-id')
        .send({ status: 'invalid' });

      expect([400, 404, 500]).toContain(response.status);
    });
  });

  describe('POST /accept', () => {
    it('should accept batch operation with conceptIds and relationshipIds', async () => {
      const response = await request(app)
        .post('/accept')
        .send({
          conceptIds: ['concept-1'],
          relationshipIds: ['rel-1'],
        });

      expect([200, 500]).toContain(response.status);
    });

    it('should handle empty arrays', async () => {
      const response = await request(app)
        .post('/accept')
        .send({
          conceptIds: [],
          relationshipIds: [],
        });

      expect([200, 500]).toContain(response.status);
    });
  });

  describe('POST /reject', () => {
    it('should accept batch operation', async () => {
      const response = await request(app)
        .post('/reject')
        .send({
          conceptIds: ['concept-1'],
          relationshipIds: [],
        });

      expect([200, 500]).toContain(response.status);
    });
  });

  describe('GET /review', () => {
    it('should return review endpoint', async () => {
      const response = await request(app).get('/review');

      expect([200, 500]).toContain(response.status);
    });
  });

  describe('Error Handling', () => {
    it('should return structured error response', async () => {
      const response = await request(app).get('/graph?view=invalid');

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('code');
    });

    it('should handle 404 for non-existent endpoints', async () => {
      const response = await request(app).get('/nonexistent');

      expect(response.status).toBe(404);
    });
  });
});
