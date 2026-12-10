import path from 'path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { buildSitemap, editorialPaths, publicPaths } from './src/seo/routes.mjs';
import { buildLinkCoverage } from './src/content/articles/graph.mjs';
import { renderEditorialHtml } from './scripts/prerender-editorial.mjs';

// ----------------------------------------------------------------------

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'red-fitness-editorial',
      apply: 'build',
      generateBundle: {
        order: 'post',
        async handler(_options, bundle) {
          const index = bundle['index.html'];
          if (!index || index.type !== 'asset' || typeof index.source !== 'string') {
            throw new Error('Editorial prerender requires the built index.html');
          }

          const coverage = buildLinkCoverage(publicPaths());
          this.info(`Editorial link coverage: ${JSON.stringify(coverage)}`);
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() });

          for (const route of editorialPaths()) {
            const source = await renderEditorialHtml(index.source, route);
            this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`, source });
          }
        },
      },
    },
  ],
  resolve: {
    alias: [
      {
        find: /^~(.+)/,
        replacement: path.join(process.cwd(), 'node_modules/$1'),
      },
      {
        find: /^src(.+)/,
        replacement: path.join(process.cwd(), 'src/$1'),
      },
    ],
  },
  server: {
    port: 8032,
  },
  preview: {
    port: 8032,
  },
});
