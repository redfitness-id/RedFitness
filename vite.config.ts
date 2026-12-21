import publishedSnapshot from './src/content/articles/published-snapshot.mjs';
import path from 'path';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { commercialPages, renderCommercialHtml } from './scripts/prerender-commercial.mjs';
import { getSectionDefaults } from './src/content';
import { buildSitemap, editorialPaths, publicPaths } from './src/seo/routes.mjs';
import { buildLinkCoverage } from './src/content/articles/graph.mjs';
import { articlePath, getArticle } from './src/content/articles/index.mjs';
import { articleRedirects } from './src/content/articles/redirects.mjs';
import { renderEditorialHtml } from './scripts/prerender-editorial.mjs';

const redirects = articleRedirects();
const redirectsBySource = new Map(redirects.map(({ source, destination }) => [source, destination]));

// ----------------------------------------------------------------------

export default defineConfig(({ mode }) => ({
  define: {
    'import.meta.env.VITE_CONSENT_PREVIEW': JSON.stringify(process.env.VERCEL_ENV === 'preview' ? 'true' : 'false'),
    __EDITORIAL_RUNTIME_CLIENT__: JSON.stringify(loadEnv(mode, process.cwd()).VITE_EDITORIAL_RUNTIME_PUBLISHING === 'true'),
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
          const pathname = url.pathname.replace(/\/+$/, '') || '/';
          const destination = redirectsBySource.get(pathname);
          if (destination) {
            response.writeHead(308, { Location: destination + url.search });
            response.end();
            return;
          }
          const commercial = commercialPages(getSectionDefaults);
          if (pathname !== '/' && (commercial.has(pathname) || editorialPaths().includes(pathname) ||
            Object.entries(publishedSnapshot?.history ?? {}).some(([articleId, entry]) =>
              articlePath({ ...entry, articleId }) === pathname))) {
            request.url = `${pathname}.html${url.search}`;
          } else if (pathname !== '/' && !path.extname(pathname) && request.headers.accept?.includes('text/html')) {
            // Match Vercel's SPA fallback instead of serving the prerendered homepage.
            request.url = `/app.html${url.search}`;
          }
          return next();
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
          const retired = Object.entries(publishedSnapshot?.history ?? {})
            .filter(([id]) => !getArticle(id)).map(([articleId, history]) => articlePath({ ...history, articleId }));
          if (JSON.stringify(redirects) !== JSON.stringify(vercel.redirects)
            || redirects.some(({ source, destination }) => paths.includes(source) || (!paths.includes(destination) && !retired.includes(destination)))) {
            throw new Error('Vercel article redirects must match the retired URL catalog and target canonical pages directly');
          }
          this.info(`Editorial link coverage: ${JSON.stringify(coverage)}`);
          if (!process.env.VERCEL) {
            this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: buildSitemap() });
          }
          this.emitFile({ type: 'asset', fileName: 'editorial-release.json',
            source: JSON.stringify({ id: publishedSnapshot?.id ?? 'repository-v3' }) });

          // The hosted Function owns editorial URLs, including unavailable articles.
          if (!process.env.VERCEL) {
            for (const route of retired) {
              this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`,
                source: '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Artikel tidak tersedia | RED FITNESS</title><main><h1>Artikel tidak tersedia</h1><a href="/articles">Lihat artikel</a></main></html>' });
            }
            for (const route of editorialPaths()) {
              const source = await renderEditorialHtml(index.source, route);
              this.emitFile({ type: 'asset', fileName: `${route.slice(1)}.html`, source });
            }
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
}));
