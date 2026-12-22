import { waitUntil } from '@vercel/functions';
import { readFile } from 'node:fs/promises';
import { articlePath } from '../src/content/articles/index.mjs';
import { buildSitemap, SITE_ORIGIN, getPublicMetadata } from '../src/seo/routes.mjs';
import { renderEditorialHtml } from '../scripts/prerender-editorial.mjs';
import { INDEXNOW_KEY_PATH, notifyIndexNow, productionIndexNowKey } from '../scripts/indexnow.mjs';
import { isEligibleArticleId, publicationCandidate, publicationStatus, publicCatalog, starterCatalog, withdrawalCandidate } from '../scripts/editorial-runtime.mjs';

const noIndex = '<!doctype html><html lang="id"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Artikel tidak tersedia | RED FITNESS</title><main><h1>Artikel tidak tersedia</h1><a href="/articles">Lihat artikel</a></main></html>';
const send = (res, status, body, type = 'application/json; charset=utf-8') => {
  res.statusCode = status;
  res.setHeader('Content-Type', type);
  res.end(type.startsWith('application/json') ? JSON.stringify(body) : body);
};

export function createEditorialHandler({
  environment = process.env,
  fetcher = fetch,
  defer = waitUntil,
  shell = () => readFile(new URL('../dist/app.html', import.meta.url), 'utf8'),
} = {}) {
  const enabled = environment.EDITORIAL_RUNTIME_ENABLED === 'true';
  const indexNowKey = productionIndexNowKey(environment);
  const catalogEndpoint = '/rest/v1/editorial_public_catalog?singleton=eq.true';
  let cached;
  let loading;
  function db(path, token, body, signal = AbortSignal.timeout(6000)) {
    const key = environment.EDITORIAL_RUNTIME_SERVICE_KEY;
    const url = environment.VITE_SUPABASE_URL;
    if (!key || !url) throw new Error('Editorial database is unavailable.');
    return fetcher(url + path, {
      method: body ? 'POST' : 'GET',
      headers: { apikey: key, authorization: token, 'content-type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
      signal,
    });
  }

  const privileged = () => 'Bearer ' + environment.EDITORIAL_RUNTIME_SERVICE_KEY;
  const data = async (path, token, body, signal) => {
    const response = await db(path, token, body, signal);
    if (!response.ok) throw new Error('Editorial database request failed.');
    return response.json();
  };
  async function catalogRow(signal) {
    if (!enabled) return { version: 0, catalog: starterCatalog };
    const [row] = await data(catalogEndpoint + '&select=version,catalog', privileged(), undefined, signal);
    return row ?? { version: 0, catalog: starterCatalog };
  }

  function catalogKey(row) {
    if (!row) return null;
    if (!Number.isSafeInteger(row.version) || row.version < 1 || typeof row.updated_at !== 'string') {
      throw new Error('Invalid published catalog version.');
    }
    // The commit timestamp also distinguishes a reused version after a restore.
    return row.version + ':' + row.updated_at;
  }

  async function readPublicCatalog(useCache, signal) {
    if (!enabled) return { catalog: publicCatalog(starterCatalog), cache: 'bypass' };
    if (!useCache) return { catalog: publicCatalog((await catalogRow(signal)).catalog), cache: 'bypass' };

    // Probe the committed version for each request, including a warm instance on
    // another region. Do not share probes or fall back to a stale snapshot.
    const [row] = await data(catalogEndpoint + '&select=version,updated_at', privileged(), undefined, signal);
    if (!row && cached?.key != null) throw new Error('Published catalog missing.');
    const key = catalogKey(row);
    if (cached?.key === key) return { catalog: cached.catalog, cache: 'hit' };

    if (!loading || loading.key !== key) {
      const load = async () => {
        if (key === null) return { key, catalog: publicCatalog(starterCatalog) };
        const [latest] = await data(catalogEndpoint + '&select=version,updated_at,catalog', privileged(), undefined, signal);
        if (!latest || latest.version < row.version) throw new Error('Published catalog version unavailable.');
        return { key: catalogKey(latest), catalog: publicCatalog(latest.catalog) };
      };
      loading = { key, result: load() };
    }
    const request = loading;
    try {
      const snapshot = await request.result;
      if (loading === request) cached = snapshot;
      return { catalog: snapshot.catalog, cache: 'miss' };
    } finally {
      if (loading === request) loading = undefined;
    }
  }

  async function editorialRole(token) {
    if (!/^Bearer \S+$/.test(token)) return null;
    const role = await db('/rest/v1/rpc/editorial_role', token, {});
    return role.ok ? role.json() : null;
  }

  async function commit(res, { actor, articleId, revision, version, catalog, operation, path, notificationPath = path, action = operation }) {
    if (Buffer.byteLength(JSON.stringify(publicCatalog(catalog))) > 4_000_000) {
      return send(res, 422, { message: 'The public article catalog exceeds the supported response size.' });
    }
    const saved = await db('/rest/v1/rpc/editorial_publish_catalog', privileged(), {
      p_actor: actor.id, p_article: articleId, p_revision: revision, p_version: version, p_catalog: catalog, p_operation: operation,
    });
    if (!saved.ok) return send(res, saved.status >= 500 ? 503 : 409, { message: 'The change could not be completed. Reload and check the article status.' });
    if (!await saved.json()) return send(res, 409, { message: 'Another publication changed the catalog. Reload before retrying.' });
    notifyIndexNow({ key: indexNowKey, path: notificationPath, articleId, action, fetcher, defer });
    return send(res, 200, { path });
  }

  async function publish(req, res) {
    if (!enabled) return send(res, 503, { message: 'Database publishing is disabled.' });
    const token = req.headers.authorization ?? '';
    if (!/^Bearer \S+$/.test(token)) return send(res, 401, { message: 'Sign in before publishing.' });
    const user = await db('/auth/v1/user', token);
    if (!user.ok) return send(res, 401, { message: 'Sign in again before publishing.' });
    const actor = await user.json();
    const role = await editorialRole(token);
    const input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { articleId, revision, operation = 'publish' } = input ?? {};
    if (!['publish', 'unpublish'].includes(operation) || typeof articleId !== 'string' || !isEligibleArticleId(articleId)) {
      return send(res, 400, { message: 'Select an eligible article.' });
    }
    if (!(role === 'admin' || (role === 'publisher' && operation === 'publish'))) {
      return send(res, 403, { message: 'Publishing permission required.' });
    }
    if (operation === 'unpublish') {
      const { version, catalog } = await catalogRow();
      const next = withdrawalCandidate(catalog, articleId);
      if (!next) return send(res, 200, {});
      const notificationPath = articlePath({ ...next.history[articleId], articleId });
      return commit(res, { actor, articleId, revision: null, version, catalog: next, operation, notificationPath });
    }
    if (!Number.isSafeInteger(revision) || revision < 1) {
      return send(res, 400, { message: 'Select an eligible reviewed revision.' });
    }
    const [{ version, catalog }, drafts] = await Promise.all([
      catalogRow(),
      data('/rest/v1/editorial_articles?select=article_id,revision,status,document&article_id=eq.' + articleId, token),
    ]);
    const [draft] = drafts;
    if (!draft || draft.revision !== revision || draft.status !== 'review') {
      return send(res, 409, { message: 'Reload and review the latest revision before publishing.' });
    }
    const live = catalog.articles.find(item => item.articleId === articleId);
    if (live && catalog.revisions[articleId] === revision) return send(res, 200, { path: articlePath(live) });
    const ids = [draft.document.authorId, draft.document.reviewedByAuthorId].filter(Boolean);
    if (!ids.every(id => typeof id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) {
      return send(res, 400, { message: 'Select an existing author or reviewer.' });
    }
    const people = ids.length ? await data('/rest/v1/editorial_authors?select=author_id,document&author_id=in.(' + ids.join(',') + ')', token) : [];
    const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta', dateStyle: 'short' }).format(new Date());
    let candidate;
    try { candidate = publicationCandidate(catalog, draft, people, today); }
    catch { return send(res, 422, { message: 'Check the reviewed article, author and internal links before publishing.' }); }

    return commit(res, { actor, articleId, revision, version, catalog: candidate.catalog, operation, path: candidate.canonicalPath, action: live ? 'update' : 'publish' });
  }

  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Editorial-Source', 'function');
    let publicRoute;
    let cache = 'bypass';
    const started = performance.now();
    const respond = (status, body, type = 'application/json; charset=utf-8') => {
      if (publicRoute) {
        const duration = Math.round(performance.now() - started);
        res.setHeader('Server-Timing', `editorial;dur=${duration};desc="${cache}"`);
        if (status === 503) res.setHeader('Retry-After', '30');
        if (status >= 500 || duration >= 1000) {
          console.warn(JSON.stringify({ event: 'editorial_public_response', route: publicRoute, status, duration_ms: duration, cache }));
        }
      }
      if (req.method === 'HEAD') {
        res.statusCode = status;
        res.setHeader('Content-Type', type);
        return res.end();
      }
      return send(res, status, body, type);
    };
    try {
      const params = new URL(req.url, SITE_ORIGIN).searchParams;
      const paths = params.getAll('path');
      if (paths.includes(INDEXNOW_KEY_PATH)) {
        res.setHeader('X-Robots-Tag', 'noindex');
        if (req.method !== 'GET' && req.method !== 'HEAD') return respond(405, { message: 'Method not allowed.' });
        if (!indexNowKey || paths.length !== 1) return respond(404, 'Not found', 'text/plain; charset=utf-8');
        return respond(200, indexNowKey, 'text/plain; charset=utf-8');
      }
      if (req.method === 'POST') return await publish(req, res);
      if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { message: 'Method not allowed.' });
      if (paths.length !== 1) return respond(404, noIndex, 'text/html; charset=utf-8');
      const path = paths[0];
      if (path === 'status') {
        res.setHeader('X-Robots-Tag', 'noindex');
        if (!enabled) return respond(503, { message: 'Database publishing is disabled.' });
        const role = await editorialRole(req.headers.authorization ?? '');
        if (!['admin', 'publisher', 'editor'].includes(role)) return respond(403, { message: 'Editorial access required.' });
        const id = params.get('id');
        if (!/^a\d{4,15}$/.test(id ?? '')) return respond(400, { message: 'Invalid article ID.' });
        return respond(200, publicationStatus((await catalogRow()).catalog, id));
      }
      if (path === 'catalog') {
        res.setHeader('X-Robots-Tag', 'noindex');
        publicRoute = 'catalog';
      } else if (path === '/sitemap.xml') publicRoute = 'sitemap';
      else if (/^\/articles(?:\/[a-z0-9-]+\/a\d{4,15}\/[a-z0-9-]+)?\/?$/i.test(path)) publicRoute = 'articles';
      else if (/^\/authors\/[a-z0-9-]+\/?$/i.test(path)) publicRoute = 'authors';
      else return respond(404, noIndex, 'text/html; charset=utf-8');

      const anonymous = req.headers.authorization === undefined && req.headers.cookie === undefined;
      const result = await readPublicCatalog(anonymous, AbortSignal.timeout(3000));
      const { catalog } = result;
      cache = result.cache;
      if (path === 'catalog') return respond(200, catalog);
      if (path === '/sitemap.xml') return respond(200, buildSitemap(catalog), 'application/xml; charset=utf-8');
      const meta = getPublicMetadata(path, catalog);
      if (!meta || (!meta.article && !meta.author && meta.path !== '/articles')) return respond(404, noIndex, 'text/html; charset=utf-8');
      const html = await renderEditorialHtml(await shell(), meta.path, catalog);
      return respond(200, html, 'text/html; charset=utf-8');
    } catch {
      return respond(503, { message: 'Editorial content is temporarily unavailable.' });
    }
  };
}

export default createEditorialHandler();
