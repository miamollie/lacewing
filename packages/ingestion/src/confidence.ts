/**
 * Confidence scoring for extracted entities.
 * Combines multiple factors to estimate epistemic certainty.
 *
 * Strategy (from docs/design/confidence-estimator.md):
 * - LLM self-report: 0.5 weight (what the model thinks)
 * - Description completeness: 0.3 weight (non-empty, ≥20 chars)
 * - Type specificity: 0.2 weight (known types vs generic "thing")
 */

import type { ExtractedEntity, ConfidenceScores } from './types.js';

const KNOWN_TYPES = new Set([
  'pattern',
  'tool',
  'concept',
  'algorithm',
  'protocol',
  'framework',
  'library',
  'architecture',
  'practice',
  'principle',
  'method',
  'technique',
]);

/**
 * Score the confidence of an extracted concept based on multiple factors.
 *
 * Returns a score between 0 and 1:
 * - 0.8–1.0: High confidence (well-described, specific type, LLM agreement)
 * - 0.5–0.8: Medium confidence (some details, reasonable type)
 * - 0.2–0.5: Low confidence (sparse data, generic type)
 * - 0.0–0.2: Very low confidence (minimal information)
 *
 * @param entity The extracted entity to score
 * @returns ConfidenceScores with breakdown and final score
 */
export function scoreConfidence(entity: ExtractedEntity): ConfidenceScores {
  // Factor 1: LLM self-report (0–1, default 0.5 if missing)
  const llmConfidence = entity.llmConfidence ?? 0.5;
  const llmScore = Math.max(0, Math.min(1, llmConfidence)); // clamp to [0, 1]

  // Factor 2: Description completeness (0–1)
  const description = entity.description ?? '';
  const hasDescription = description.trim().length >= 20;
  const completenessScore = hasDescription ? 1.0 : 0.3;

  // Factor 3: Type specificity (0–1)
  const type = entity.entityType ?? '';
  const isKnownType = KNOWN_TYPES.has(type.toLowerCase());
  const isGeneric = type.toLowerCase() === 'thing' || type === '';
  let specificityScore = 0.5; // default for unknown types
  if (isGeneric) {
    specificityScore = 0.1;
  } else if (isKnownType) {
    specificityScore = 1.0;
  }

  // Weighted average: 0.5 * LLM + 0.3 * Completeness + 0.2 * Specificity
  const final = 0.5 * llmScore + 0.3 * completenessScore + 0.2 * specificityScore;

  return {
    llmConfidence: llmScore,
    completeness: completenessScore,
    specificity: specificityScore,
    final: Math.max(0, Math.min(1, final)), // clamp final to [0, 1]
  };
}

/**
 * Get a human-readable confidence level based on final score.
 *
 * @param score Final confidence score (0–1)
 * @returns One of "very-low", "low", "medium", "high"
 */
export function getConfidenceLevel(score: number): string {
  if (score >= 0.8) return 'high';
  if (score >= 0.5) return 'medium';
  if (score >= 0.2) return 'low';
  return 'very-low';
}
