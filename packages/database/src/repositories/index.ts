import type { Db } from '../client.js';
import { createConceptRepo } from './concept.js';
import { createRelationshipRepo } from './relationship.js';
import { createDocumentRepo } from './document.js';
import { createEvidenceRepo } from './evidence.js';

export function createRepos(db: Db) {
  return {
    concepts: createConceptRepo(db),
    relationships: createRelationshipRepo(db),
    documents: createDocumentRepo(db),
    evidence: createEvidenceRepo(db),
  };
}

export type Repos = ReturnType<typeof createRepos>;

export { createConceptRepo } from './concept.js';
export { createRelationshipRepo } from './relationship.js';
export { createDocumentRepo } from './document.js';
export { createEvidenceRepo } from './evidence.js';
