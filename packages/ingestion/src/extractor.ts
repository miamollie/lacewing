/**
 * LLM-based extractor for knowledge entities.
 * Sends markdown chunks to Ollama with a structured JSON prompt,
 * requesting concepts and relationships.
 */

import type { TextChunk, ExtractedEntities, ExtractedEntity } from './types.js';

export interface OllamaConfig {
  host: string;
  model: string;
  timeout?: number; // milliseconds (default 30000)
}

/**
 * Ollama API response structure (streaming mode simplified to full response).
 */
interface OllamaResponse {
  model: string;
  response: string;
  done: boolean;
}

/**
 * Call Ollama API to extract entities from a chunk.
 * Uses structured JSON prompt to request concepts and relationships.
 *
 * @param chunk The text chunk to extract from
 * @param config Ollama host, model name, timeout
 * @returns Extracted entities with raw LLM output
 *
 * @throws Error if Ollama is unreachable or returns invalid JSON
 */
export async function extract(chunk: TextChunk, config: OllamaConfig): Promise<ExtractedEntities> {
  const timeout = config.timeout ?? 30000;

  const prompt = buildExtractionPrompt(chunk.content);

  try {
    const response = await callOllama(config.host, config.model, prompt, timeout);
    const parsed = parseExtractedJSON(response);

    return {
      chunk,
      concepts: parsed.concepts || [],
      relationships: parsed.relationships || [],
      errors: parsed.errors || [],
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      chunk,
      concepts: [],
      relationships: [],
      errors: [message],
    };
  }
}

/**
 * Build the prompt for structured entity extraction.
 * Asks Ollama to return JSON with concepts and relationships.
 */
function buildExtractionPrompt(content: string): string {
  return `You are a knowledge extraction system. Analyze the following text and extract:
1. Key CONCEPTS (name, type, description, your confidence 0-1)
2. RELATIONSHIPS between concepts (source, target, type)

Text to analyze:
"""
${content}
"""

Return a JSON object with this structure:
{
  "concepts": [
    {
      "name": "string",
      "type": "one of: pattern, tool, concept, algorithm, protocol, framework, library, architecture, practice, principle",
      "description": "string",
      "confidence": 0.0–1.0
    }
  ],
  "relationships": [
    {
      "source": "concept name",
      "target": "concept name",
      "type": "one of: enables, requires, related-to, extends, implements"
    }
  ]
}

Extract only concepts and relationships that are clearly supported by the text. Be conservative: it's better to miss something than to hallucinate.`;
}

/**
 * Call the Ollama HTTP API to generate a response.
 *
 * @param host Ollama host URL (e.g., "http://localhost:11434")
 * @param model Model name (e.g., "llama3.2")
 * @param prompt The prompt to send
 * @param timeout Request timeout in milliseconds
 * @returns The full model response text
 */
async function callOllama(
  host: string,
  model: string,
  prompt: string,
  timeout: number,
): Promise<string> {
  const url = `${host}/api/generate`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        prompt,
        stream: false, // simplified: wait for full response
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Ollama returned ${response.status}: ${response.statusText}`);
    }

    const data = (await response.json()) as OllamaResponse;
    return data.response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Parse the LLM response and extract JSON.
 * Attempts to find and parse a JSON object in the response.
 *
 * @param response Raw LLM response text
 * @returns Parsed entities with extracted concepts and relationships
 */
function parseExtractedJSON(response: string): {
  concepts?: ExtractedEntity[];
  relationships?: ExtractedEntity[];
  errors?: string[];
} {
  // Try to extract JSON from the response (may have preamble/postamble)
  const jsonMatch = response.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      concepts: [],
      relationships: [],
      errors: ['No JSON found in LLM response'],
    };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as {
      concepts?: Array<{
        name?: string;
        type?: string;
        description?: string;
        confidence?: number;
      }>;
      relationships?: Array<{
        source?: string;
        target?: string;
        type?: string;
      }>;
    };

    // Transform to ExtractedEntity format
    const concepts: ExtractedEntity[] = (parsed.concepts || []).map((c) => ({
      type: 'concept' as const,
      name: c.name || null,
      entityType: c.type || null,
      description: c.description || null,
      llmConfidence: c.confidence,
      rawExtraction: c,
    }));

    const relationships: ExtractedEntity[] = (parsed.relationships || []).map((r) => ({
      type: 'relationship' as const,
      source: r.source || null,
      target: r.target || null,
      relationshipType: r.type || null,
      rawExtraction: r,
    }));

    return { concepts, relationships, errors: [] };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to parse JSON';
    return {
      concepts: [],
      relationships: [],
      errors: [message],
    };
  }
}
