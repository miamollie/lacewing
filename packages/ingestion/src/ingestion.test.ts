/**
 * Unit tests for the ingestion pipeline: chunker, extractor, confidence scorer.
 */

import { describe, it, expect, vi } from 'vitest';
import { chunk } from './chunker.js';
import { extract, type OllamaConfig } from './extractor.js';
import { scoreConfidence, getConfidenceLevel } from './confidence.js';
import type { TextChunk, ExtractedEntities, ExtractedEntity } from './types.js';

// ============================================================================
// CHUNKER TESTS
// ============================================================================

describe('Chunker', () => {
  describe('chunk()', () => {
    it('should split text into chunks with default size', () => {
      const text = 'x'.repeat(1000);
      const chunks = chunk(text, 'test.md');

      expect(chunks.length).toBeGreaterThan(1);
      chunks.forEach((c) => {
        expect(c.content.length).toBeLessThanOrEqual(500); // default chunk size
      });
    });

    it('should respect custom chunk size', () => {
      const text = 'x'.repeat(1000);
      const chunks = chunk(text, 'test.md', { chunkSize: 200 });

      chunks.forEach((c) => {
        expect(c.content.length).toBeLessThanOrEqual(200);
      });
    });

    it('should create overlapping chunks', () => {
      const text = 'abcdefghijklmnopqrstuvwxyz'.repeat(20);
      const chunks = chunk(text, 'test.md', { chunkSize: 100, overlap: 50 });

      expect(chunks.length).toBeGreaterThan(1);
      // At least some overlap should exist (not checking exact bytes, just structure)
      if (chunks.length > 1) {
        expect(chunks[0]!.offset).toBeLessThan(chunks[1]!.offset);
      }
    });

    it('should preserve metadata (source, index, offset)', () => {
      const text = 'hello world\nthis is a test';
      const chunks = chunk(text, 'examples/test.md');

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks[0]!.source).toBe('examples/test.md');
      expect(chunks[0]!.index).toBe(0);
      expect(chunks[0]!.offset).toBe(0);

      if (chunks.length > 1) {
        expect(chunks[1]!.index).toBe(1);
        expect(chunks[1]!.offset).toBeGreaterThan(0);
      }
    });

    it('should assign unique IDs to each chunk', () => {
      const text = 'x'.repeat(1000);
      const chunks = chunk(text, 'test.md');

      const ids = new Set(chunks.map((c) => c.id));
      expect(ids.size).toBe(chunks.length); // all unique
    });

    it('should reject invalid chunk size', () => {
      expect(() => chunk('text', 'test.md', { chunkSize: 0 })).toThrow();
      expect(() => chunk('text', 'test.md', { chunkSize: -1 })).toThrow();
    });

    it('should reject invalid overlap', () => {
      expect(() => chunk('text', 'test.md', { overlap: -1 })).toThrow();
      expect(() => chunk('text', 'test.md', { chunkSize: 100, overlap: 100 })).toThrow();
      expect(() => chunk('text', 'test.md', { chunkSize: 100, overlap: 150 })).toThrow();
    });

    it('should return empty array for empty input', () => {
      expect(chunk('', 'test.md')).toEqual([]);
      expect(chunk('   \n\n  ', 'test.md')).toEqual([]);
    });

    it('should trim whitespace from chunk content', () => {
      const text = '  hello world  \n  foo bar  ';
      const chunks = chunk(text, 'test.md', { chunkSize: 100, overlap: 20 });

      chunks.forEach((c) => {
        expect(c.content).toBe(c.content.trim());
      });
    });
  });
});

// ============================================================================
// CONFIDENCE SCORER TESTS
// ============================================================================

describe('Confidence Scorer', () => {
  describe('scoreConfidence()', () => {
    it('should score a well-described entity highly', () => {
      const entity: ExtractedEntity = {
        type: 'concept',
        name: 'Microservices',
        entityType: 'architecture',
        description:
          'An architectural style that structures an application as a collection of loosely coupled services.',
        llmConfidence: 0.9,
        rawExtraction: {},
      };

      const scores = scoreConfidence(entity);
      expect(scores.final).toBeGreaterThan(0.7);
      expect(scores.final).toBeLessThanOrEqual(1);
    });

    it('should score a poorly-described entity lower', () => {
      const entity: ExtractedEntity = {
        type: 'concept',
        name: 'Thing',
        entityType: 'thing',
        description: '', // empty
        llmConfidence: 0.3,
        rawExtraction: {},
      };

      const scores = scoreConfidence(entity);
      expect(scores.final).toBeLessThan(0.5);
    });

    it('should weight LLM confidence at 0.5', () => {
      const entity: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'concept',
        description: 'A test entity with good description.',
        llmConfidence: 1.0,
        rawExtraction: {},
      };

      const scores = scoreConfidence(entity);
      expect(scores.llmConfidence).toBe(1.0);
      expect(scores.final).toBeGreaterThan(0.5 * 1.0); // LLM part alone is 0.5
    });

    it('should penalize generic types', () => {
      const good: ExtractedEntity = {
        type: 'concept',
        name: 'Pattern',
        entityType: 'pattern',
        description: 'A well-documented pattern.',
        llmConfidence: 0.7,
        rawExtraction: {},
      };

      const generic: ExtractedEntity = {
        type: 'concept',
        name: 'Thing',
        entityType: 'thing',
        description: 'A well-documented thing.',
        llmConfidence: 0.7,
        rawExtraction: {},
      };

      const goodScores = scoreConfidence(good);
      const genericScores = scoreConfidence(generic);

      expect(goodScores.final).toBeGreaterThan(genericScores.final);
    });

    it('should default LLM confidence to 0.5 if missing', () => {
      const entity: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'concept',
        description: 'A test.',
        rawExtraction: {},
      };

      const scores = scoreConfidence(entity);
      expect(scores.llmConfidence).toBe(0.5);
    });

    it('should clamp final score to [0, 1]', () => {
      const entity1: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'pattern',
        description: 'x'.repeat(100),
        llmConfidence: 2.0, // out of range
        rawExtraction: {},
      };

      const entity2: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'thing',
        description: '',
        llmConfidence: -1.0,
        rawExtraction: {},
      };

      expect(scoreConfidence(entity1).final).toBeLessThanOrEqual(1);
      expect(scoreConfidence(entity2).final).toBeGreaterThanOrEqual(0);
    });

    it('should reward descriptions >= 20 characters', () => {
      const short: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'concept',
        description: 'short',
        llmConfidence: 0.5,
        rawExtraction: {},
      };

      const long: ExtractedEntity = {
        type: 'concept',
        name: 'Test',
        entityType: 'concept',
        description: 'This is a sufficiently long description with lots of detail.',
        llmConfidence: 0.5,
        rawExtraction: {},
      };

      const shortScores = scoreConfidence(short);
      const longScores = scoreConfidence(long);

      expect(longScores.completeness).toBeGreaterThan(shortScores.completeness);
    });

    it('should recognize known entity types', () => {
      const knownTypes = [
        'pattern',
        'tool',
        'concept',
        'algorithm',
        'protocol',
        'framework',
        'library',
      ];

      knownTypes.forEach((type) => {
        const entity: ExtractedEntity = {
          type: 'concept',
          name: 'Test',
          entityType: type,
          description: 'A test.',
          llmConfidence: 0.5,
          rawExtraction: {},
        };

        const scores = scoreConfidence(entity);
        expect(scores.specificity).toBe(1.0);
      });
    });
  });

  describe('getConfidenceLevel()', () => {
    it('should return high for scores >= 0.8', () => {
      expect(getConfidenceLevel(0.8)).toBe('high');
      expect(getConfidenceLevel(0.95)).toBe('high');
      expect(getConfidenceLevel(1.0)).toBe('high');
    });

    it('should return medium for scores 0.5–0.8', () => {
      expect(getConfidenceLevel(0.5)).toBe('medium');
      expect(getConfidenceLevel(0.65)).toBe('medium');
      expect(getConfidenceLevel(0.799)).toBe('medium');
    });

    it('should return low for scores 0.2–0.5', () => {
      expect(getConfidenceLevel(0.2)).toBe('low');
      expect(getConfidenceLevel(0.35)).toBe('low');
      expect(getConfidenceLevel(0.499)).toBe('low');
    });

    it('should return very-low for scores < 0.2', () => {
      expect(getConfidenceLevel(0.0)).toBe('very-low');
      expect(getConfidenceLevel(0.1)).toBe('very-low');
      expect(getConfidenceLevel(0.199)).toBe('very-low');
    });
  });
});

// ============================================================================
// EXTRACTOR TESTS (Mocked Ollama)
// ============================================================================

describe('Extractor', () => {
  describe('extract() with mocked Ollama', () => {
    it('should extract concepts and relationships from mocked response', async () => {
      // Mock fetch
      global.fetch = vi.fn(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          model: 'llama3.2',
          response: JSON.stringify({
            concepts: [
              {
                name: 'Microservices',
                type: 'architecture',
                description: 'Architectural style with loosely coupled services.',
                confidence: 0.9,
              },
            ],
            relationships: [
              {
                source: 'Microservices',
                target: 'REST',
                type: 'related-to',
              },
            ],
          }),
          done: true,
        }),
      })) as any;

      const chunk: TextChunk = {
        id: 'chunk-1',
        content: 'Microservices are an architectural pattern...',
        source: 'test.md',
        index: 0,
        offset: 0,
        length: 44,
      };

      const config: OllamaConfig = {
        host: 'http://localhost:11434',
        model: 'llama3.2',
      };

      const result = await extract(chunk, config);

      expect(result.chunk).toBe(chunk);
      expect(result.concepts.length).toBe(1);
      expect(result.concepts[0]?.name).toBe('Microservices');
      expect(result.relationships.length).toBe(1);
    });

    it('should handle Ollama errors gracefully', async () => {
      global.fetch = vi.fn(async () => {
        throw new Error('Connection refused');
      }) as any;

      const chunk: TextChunk = {
        id: 'chunk-1',
        content: 'Test content',
        source: 'test.md',
        index: 0,
        offset: 0,
        length: 12,
      };

      const config: OllamaConfig = {
        host: 'http://localhost:11434',
        model: 'llama3.2',
      };

      const result = await extract(chunk, config);

      expect(result.concepts.length).toBe(0);
      expect(result.errors && result.errors.length).toBeGreaterThan(0);
    });

    it('should handle malformed JSON in response', async () => {
      global.fetch = vi.fn(async () => ({
        ok: true,
        status: 200,
        statusText: 'OK',
        json: async () => ({
          model: 'llama3.2',
          response: 'Invalid JSON { broken',
          done: true,
        }),
      })) as any;

      const chunk: TextChunk = {
        id: 'chunk-1',
        content: 'Test content',
        source: 'test.md',
        index: 0,
        offset: 0,
        length: 12,
      };

      const config: OllamaConfig = {
        host: 'http://localhost:11434',
        model: 'llama3.2',
      };

      const result = await extract(chunk, config);

      expect(result.concepts.length).toBe(0);
      expect(result.errors && result.errors.length).toBeGreaterThan(0);
    });

    it('should handle HTTP 500 errors', async () => {
      global.fetch = vi.fn(async () => ({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
      })) as any;

      const chunk: TextChunk = {
        id: 'chunk-1',
        content: 'Test content',
        source: 'test.md',
        index: 0,
        offset: 0,
        length: 12,
      };

      const config: OllamaConfig = {
        host: 'http://localhost:11434',
        model: 'llama3.2',
      };

      const result = await extract(chunk, config);

      expect(result.errors?.length).toBeGreaterThan(0);
    });
  });
});
