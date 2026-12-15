import path from 'path';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { commercialPages, renderCommercialHtml } from './scripts/prerender-commercial.mjs';
import { getSectionDefaults } from './src/content';
import { buildSitemap, editorialPaths, publicPaths } from './src/seo/routes.mjs';
import { buildLinkCoverage } from './src/content/articles/graph.mjs';
import { articleRedirects } from './src/content/articles/redirects.mjs';
import { renderEditorialHtml } from './scripts/prerender-editorial.mjs';

const redirects = articleRedirects();
const redirectsBySource = new Map(redirects.map(({ source, destination }) => [source, destination]));

// ----------------------------------------------------------------------

export default defineConfig({
  define: {
    'import.meta.env.VITE_COPY_REVIEW': JSON.stringify(
      process.env.VITE_COPY_REVIEW === 'true' || process.env.VERCEL_ENV === 'preview' ? 'true' : 'false'
    ),
  },
  plugins: [
    react(),
    {
      name: 'red-fitness-editorial',
      configurePreviewServer(server) {
        server.middlewares.use((request, response, next) => {
          const url = new URL(request.url ?? '/', 'http://localhost');
          const commercial = commercialPages(getSectionDefaults);
          if (url.pathname !== '/' && commercial.has(url.pathname)) {
            request.url = `${url.pathname}.html${url.search}`;
            return next();
          }
          const destination = redirectsBySource.get(url.pathname);
          if (!destination) return next();
          response.writeHead(308, { Location: destination + url.search });
          response.end();
        });
      },
      generateBundle: {
        order: 'post',
        async handler(_options, bundle) {
          const index = bundle['index.html'];
          if (!index || index.type !== 'asset' || typeof index.source !== 'string') {
            throw new Error('Editorial prerender requires the built index.html');
          }

          const paths = publicPaths();
          const coverage = buildLinkCoverage(paths);
          const vercel = JSON.parse(readFileSync(path.resolve('vercel.json'), 'utf8'));
          if (JSON.stringify(redirects) !== JSON.stringify(vercel.redirects)
            || redirects.some(({ source, destination }) => paths.includes(source) || !paths.includes(destination))) {
            throw new Error('Vercel article redirects must match the retired URL catalog and target canonical pages directly');
          }
          this.info(`Editorial link coverage: ${JSON.stringify(coverage)}`);
          this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() });

          for (const route of editorialPaths()) {
            const source = await renderEditorialHtml(index.source, route);
            this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`, source });
          }
        },
      },
    },
    {
      name: 'red-fitness-commercial',
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const index = bundle['index.html'];
          if (!index || index.type !== 'asset' || typeof index.source !== 'string') {
            throw new Error('Commercial prerender requires the built index.html');
          }
          const shell = index.source;
          for (const [route, content] of Array.from(commercialPages(getSectionDefaults))) {
            const source = renderCommercialHtml(shell, route, content);
            if (route === '/') index.source = source;
            else this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`, source });
          }
          this.emitFile({ type: 'asset', fileName: 'app.html', source: shell });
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
