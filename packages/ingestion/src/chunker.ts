/**
 * Markdown document chunker.
 * Splits large documents into overlapping segments for extraction.
 */

import { randomUUID } from 'crypto';
import type { TextChunk } from './types.js';

export interface ChunkOptions {
  /** Target chunk size in characters (default: 500) */
  chunkSize?: number;
  /** Overlap between chunks in characters (default: 100) */
  overlap?: number;
}

/**
 * Split a markdown document into overlapping text chunks.
 *
 * @param markdown The full markdown content to chunk
 * @param source Filename or path for metadata (e.g., "examples/mcp.md")
 * @param options Configuration for chunk size and overlap
 * @returns Array of TextChunk objects with metadata
 *
 * @example
 * const chunks = chunk(mdContent, 'examples/mcp.md', { chunkSize: 500 });
 * console.log(`Created ${chunks.length} chunks`);
 */
export function chunk(markdown: string, source: string, options: ChunkOptions = {}): TextChunk[] {
  const chunkSize = options.chunkSize ?? 500;
  const overlap = options.overlap ?? 100;

  if (chunkSize <= 0) {
    throw new Error('chunkSize must be positive');
  }

  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error('overlap must be >= 0 and < chunkSize');
  }

  if (markdown.trim().length === 0) {
    return [];
  }

  const chunks: TextChunk[] = [];
  const step = chunkSize - overlap;
  let offset = 0;
  let index = 0;

  while (offset < markdown.length) {
    const end = Math.min(offset + chunkSize, markdown.length);
    const content = markdown.substring(offset, end).trim();

    if (content.length > 0) {
      chunks.push({
        id: randomUUID(),
        content,
        source,
        index,
        offset,
        length: content.length,
      });
      index += 1;
    }

    // Stop if we've reached the end
    if (end === markdown.length) {
      break;
    }

    offset += step;
  }

  return chunks;
}
