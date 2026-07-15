---
title: Graph API
description: REST API reference for the Lacewing knowledge graph.
---

:::caution[Coming in Phase 3]
This reference will be completed when the Graph API is implemented.
:::

## Endpoints

| Method  | Path                       | Description                                          |
| ------- | -------------------------- | ---------------------------------------------------- |
| `GET`   | `/graph`                   | Accepted graph (nodes + edges)                       |
| `GET`   | `/graph?view=working`      | Working graph (all statuses)                         |
| `GET`   | `/concept/:id`             | Concept detail with confidence, status, and evidence |
| `GET`   | `/review`                  | Proposed entities awaiting governance decision       |
| `PATCH` | `/concept/:id/status`      | Accept or reject a concept                           |
| `PATCH` | `/relationship/:id/status` | Accept or reject a relationship                      |
