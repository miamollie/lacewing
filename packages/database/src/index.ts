export { createDb } from './client.js';
export type { Db } from './client.js';

export * from './schema.js';

export { createRepos } from './repositories/index.js';
export type { Repos } from './repositories/index.js';
export { createConceptRepo } from './repositories/concept.js';
export { createRelationshipRepo } from './repositories/relationship.js';
export { createDocumentRepo } from './repositories/document.js';
export { createEvidenceRepo } from './repositories/evidence.js';
export type { ConceptRepo } from './repositories/concept.js';
export type { RelationshipRepo } from './repositories/relationship.js';
export type { DocumentRepo } from './repositories/document.js';
export type { EvidenceRepo } from './repositories/evidence.js';
