import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

export default defineConfig({
  integrations: [
    starlight({
      title: 'Lacewing',
      description:
        'A local-first knowledge system that transforms notes into an evolving semantic graph.',
      social: {
        github: 'https://github.com/lacewing/lacewing',
      },
      sidebar: [
        {
          label: 'Getting Started',
          items: [
            { label: 'Introduction', slug: '' },
            { label: 'Quick Start', slug: 'getting-started/quick-start' },
          ],
        },
        {
          label: 'Concepts',
          items: [
            { label: 'Knowledge Model', slug: 'concepts/knowledge-model' },
            { label: 'Evidence & Provenance', slug: 'concepts/evidence' },
            { label: 'Graph Views', slug: 'concepts/graph-views' },
            { label: 'Ingestion Pipeline', slug: 'concepts/ingestion-pipeline' },
          ],
        },
        {
          label: 'Design',
          items: [
            { label: 'Knowledge Model', slug: 'design/knowledge-model' },
            { label: 'Confidence Estimator', slug: 'design/confidence-estimator' },
            { label: 'Decisions', slug: 'design/decisions' },
          ],
        },
        {
          label: 'Reference',
          autogenerate: { directory: 'reference' },
        },
      ],
      editLink: {
        baseUrl: 'https://github.com/lacewing/lacewing/edit/main/apps/docs/',
      },
    }),
  ],
});
