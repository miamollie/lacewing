# Confidence Estimator Design

> **Status**: Living document. Updated as implementation validates or revises these decisions.

## Purpose

The confidence estimator produces a `confidence: float (0–1)` score for each extracted concept or relationship. It is called during the ingestion pipeline, after extraction but before the governance gate.

Confidence is **epistemic** — it reflects how well-supported the claim is by its evidence. It is entirely independent of the governance `status` field.

---

## Inputs

The estimator receives:

1. The **extracted entity** (concept or relationship) as produced by the LLM
2. The **raw extraction output** from the LLM (the full JSON response, including any confidence signals the model emitted)
3. The **source chunk** that was the basis for extraction

---

## Scoring strategy (MVP)

For the MVP, the confidence estimator uses a simple heuristic model. Each factor contributes to the final score as a weighted component.

### For concepts

| Factor                    | Weight | How measured                                                                      |
| ------------------------- | ------ | --------------------------------------------------------------------------------- |
| LLM extraction confidence | 0.5    | Self-reported confidence from the LLM prompt response (`0–1`)                     |
| Description completeness  | 0.3    | Whether the description field is non-empty and ≥ 20 characters                    |
| Type specificity          | 0.2    | Whether the `type` field is a known category vs a generic fallback like `"thing"` |

Final score: weighted sum of all factors, clamped to `[0, 1]`.

### For relationships

| Factor                        | Weight | How measured                                                                                     |
| ----------------------------- | ------ | ------------------------------------------------------------------------------------------------ |
| LLM extraction confidence     | 0.5    | Self-reported confidence from the LLM prompt response                                            |
| Both concepts exist           | 0.3    | Whether source and target concepts were extracted in the same session (not just named by string) |
| Relationship type specificity | 0.2    | Whether the `relationshipType` is a specific verb phrase vs a vague term like `"relates to"`     |

---

## LLM confidence signals

The extraction prompt asks the LLM to include a `confidence` field (0–1) on each extracted entity. This is treated as a signal, not a fact — LLM self-reported confidence is poorly calibrated and weighted accordingly at 0.5.

Future improvement: replace LLM self-report with a separate verification pass.

---

## Thresholds (reference, not enforced in MVP)

| Range   | Interpretation                                              |
| ------- | ----------------------------------------------------------- |
| 0.8–1.0 | High confidence — strong evidence, specific, well-described |
| 0.5–0.8 | Medium confidence — plausible, some gaps                    |
| 0.2–0.5 | Low confidence — weak or vague evidence                     |
| 0.0–0.2 | Very low — likely noise or hallucination                    |

These thresholds are informational. The governance model (not the estimator) determines whether a concept is accepted. A low-confidence concept can still be accepted by a human; a high-confidence one may still be rejected.

---

## Future improvements (post-MVP)

- **Vector similarity**: compare extracted concept against existing accepted concepts via embedding similarity; high similarity to an existing accepted concept raises confidence
- **Cross-document corroboration**: if the same concept is independently extracted from multiple documents, confidence increases
- **Calibration data**: build a labelled dataset from human accept/reject decisions to train a calibrated confidence model
