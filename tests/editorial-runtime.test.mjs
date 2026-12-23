import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { createEditorialHandler } from '../api/editorial.mjs';
import { articlePath } from '../src/content/articles/index.mjs';
import { newestArticles } from '../src/content/articles/hub.mjs';
import { starterCatalog } from '../scripts/editorial-runtime.mjs';

const id = 'a0011';
const baseline = structuredClone(starterCatalog);
const draft = {
  article_id: id, status: 'review', revision: 2,
  document: {
    ...baseline.articles[2], title: 'Panduan Latihan Fiktur', keywordSlug: 'panduan-latihan-fiktur',
    description: 'Ringkasan fiktur yang hanya digunakan untuk pengujian.',
    primaryKeyword: '', secondaryKeywords: [], topicCluster: '', directAnswer: '', image: '',
    metaDescription: 'Deskripsi pencarian khusus untuk pengujian.', reviewedByAuthorId: undefined,
    internalLinkTargets: [], relatedArticleIds: ['a0003'], body: '## Persiapan\n\nIsi artikel fiktur.',
  },
};
const canonical = '/articles/personal-training/a0011/panduan-latihan-fiktur';
const actor = '11111111-1111-4111-8111-111111111111';

test('hub sorts by publication date, modification date, then article ID without mutating the catalog', () => {
  const item = (articleId, datePublished, dateModified) => ({ articleId, datePublished, dateModified });
  const articles = [
    item('a0001', '2026-12-01', '2026-12-25'),
    item('a0002', '2026-12-10'),
    item('a0003', '2026-12-10', '2026-12-11'),
    item('a0004', '2026-12-10', '2026-12-11'),
  ];
  assert.deepEqual(newestArticles(articles).map(article => article.articleId), ['a0004', 'a0003', 'a0002', 'a0001']);
  assert.equal(articles[0].articleId, 'a0001');
});

test('runtime publication and IndexNow follow the committed catalog lifecycle', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-21T06:00:00Z') });
  const key = 'a'.repeat(32);
  const notifications = [];
  const deferred = [];
  let releaseFirstNotification;
  const firstNotification = new Promise(resolve => { releaseFirstNotification = resolve; });
  const reports = t.mock.method(console, 'info', () => {});
  const warnings = t.mock.method(console, 'warn', () => {});
  let stored;
  let role = 'publisher';
  let conflicts = false;
  let writes = 0;
  const mockFetch = async (url, options) => {
    const endpoint = new URL(url);
    if (endpoint.href === 'https://api.indexnow.org/indexnow') {
      notifications.push(JSON.parse(options.body));
      assert.equal(options.method, 'POST');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.authorization, undefined);
      if (notifications.length === 1) {
        await firstNotification;
        return new Response(null, { status: 202 });
      }
      if (notifications.length === 2) return new Response(null, { status: 429 });
      if (notifications.length === 3) throw new Error('A failed request might contain ' + key);
      return new Response(null, { status: 200 });
    }
    const path = endpoint.pathname;
    if (path === '/auth/v1/user') return Response.json({ id: actor });
    if (path.endsWith('/editorial_role')) return Response.json(role);
    if (path.endsWith('/editorial_public_catalog')) {
      assert.equal(options.headers.authorization, 'Bearer fixture-service-role');
      return Response.json(stored ? [endpoint.searchParams.get('select') === 'version,updated_at' ? { version: stored.version, updated_at: stored.updated_at } : stored] : []);
    }
    if (path.endsWith('/editorial_articles')) return Response.json([draft]);
    if (path.endsWith('/editorial_authors')) return Response.json([]);
    if (path.endsWith('/editorial_publish_catalog')) {
      assert.equal(options.headers.authorization, 'Bearer fixture-service-role');
      const body = JSON.parse(options.body);
      assert.equal(body.p_actor, actor);
      assert.equal(body.p_revision, body.p_operation === 'unpublish' ? null : draft.revision);
      assert.equal(body.p_version, stored?.version ?? 0);
      if (conflicts) return Response.json(false);
      stored = { version: body.p_version + 1, updated_at: new Date().toISOString(), catalog: body.p_catalog };
      writes += 1;
      return Response.json(true);
    }
    throw new Error('Unexpected outbound path');
  };
  const handler = createEditorialHandler({
    environment: {
      EDITORIAL_RUNTIME_ENABLED: 'true', EDITORIAL_RUNTIME_SERVICE_KEY: 'fixture-service-role',
      VITE_SUPABASE_URL: 'https://fixture.invalid', VERCEL_ENV: 'production', INDEXNOW_KEY: key,
    },
    defer: task => deferred.push(task), fetcher: mockFetch, shell: () => readFileSync('index.html', 'utf8'),
  });
  const request = async (path, body, token, articleId = '') => {
    const res = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(value) { this.body = value; } };
    await handler({ method: body ? 'POST' : 'GET', url: '/api/editorial?' + new URLSearchParams({ path, id: articleId }),
      headers: token ? { authorization: 'Bearer fixture-user' } : {}, body }, res);
    return res;
  };

  const article = { articleId: id, revision: 2 };
  assert.equal((await request(canonical)).statusCode, 404);
  assert.equal((await request('status', null, false, id)).statusCode, 403);
  const status = async () => JSON.parse((await request('status', null, true, id)).body);
  assert.deepEqual(await status(), { published: false, identity: null });
  assert.doesNotMatch((await request('/articles')).body, /Panduan Latihan Fiktur/);
  assert.equal((await request('', article)).statusCode, 401);
  role = 'editor';
  assert.equal((await request('', article, true)).statusCode, 403);
  role = 'publisher';
  for (const blocked of ['a0009', 'a0010']) {
    assert.equal((await request('', { ...article, articleId: blocked }, true)).statusCode, 400);
  }
  draft.status = 'draft';
  assert.equal((await request('', article, true)).statusCode, 409);
  draft.status = 'review';
  conflicts = true;
  assert.equal((await request('', article, true)).statusCode, 409);
  assert.equal((await request(canonical)).statusCode, 404);
  conflicts = false;
  assert.equal(deferred.length, 0);

  assert.deepEqual(JSON.parse((await request('', article, true)).body), { path: canonical });
  assert.equal((await request('', article, true)).statusCode, 200);
  assert.equal(writes, 1);
  // The HTTP response completed while the notification was still held.
  assert.equal(deferred.length, 1);
  releaseFirstNotification();
  await Promise.all(deferred);
  assert.deepEqual(notifications, [{
    host: 'www.redfitness.co.id', key,
    keyLocation: 'https://www.redfitness.co.id/indexnow-key.txt',
    urlList: ['https://www.redfitness.co.id' + canonical],
  }]);
  let beforeWithdrawal = await status();
  assert.equal(beforeWithdrawal.published, true);
  assert.equal(beforeWithdrawal.identity.keywordSlug, 'panduan-latihan-fiktur');
  assert.ok(beforeWithdrawal.identity.datePublished);
  const html = await request(canonical);
  assert.equal(html.statusCode, 200);
  assert.equal(html.headers['Cache-Control'], 'no-store');
  assert.match(html.body, /<h1>Panduan Latihan Fiktur<\/h1>/);
  assert.match(html.body, /<h2>Persiapan<\/h2>/);
  assert.match(html.body, /"@type":"Article"/);
  assert.match(html.body, /<title>Panduan Latihan Fiktur \| RED FITNESS<\/title>/);
  assert.ok(html.body.includes(draft.document.description));
  assert.ok(html.body.includes(`name="description" content="${draft.document.metaDescription}"`));
  assert.doesNotMatch(html.body, /<img[^>]+class="editorial-cover"|<p class="editorial-answer">/);
  assert.equal(stored.catalog.articles.at(-1).primaryKeyword, draft.document.title);
  assert.equal(stored.catalog.articles.at(-1).topicCluster, draft.document.rubricSlug);
  assert.ok(html.body.includes('rel="canonical" href="https://www.redfitness.co.id' + canonical + '"'));
  const hub = (await request('/articles')).body;
  assert.match(hub, /Panduan Latihan Fiktur/);
  const hubSchema = JSON.parse(hub.match(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/)[1]);
  assert.equal(hubSchema['@type'], 'CollectionPage');
  assert.equal(hubSchema.mainEntity.itemListElement[0].url, 'https://www.redfitness.co.id' + canonical);
  assert.equal(hubSchema.mainEntity.itemListElement.length, baseline.articles.length + 1);
  assert.ok(hub.indexOf(canonical) < hub.indexOf(articlePath(baseline.articles[0])));
  assert.match(hub, /<img src="\/assets\/background\/home\/9\.webp" alt="" loading="lazy" class="editorial-card-cover"/);
  assert.match((await request('/authors/red-fitness')).body, /Panduan Latihan Fiktur/);
  const sitemap = (await request('/sitemap.xml')).body;
  assert.ok(sitemap.includes('<loc>https://www.redfitness.co.id/highlight</loc>'));
  assert.doesNotMatch(sitemap, /\/highligth<\/loc>/);
  assert.ok(sitemap.includes(canonical + '</loc><lastmod>2026-12-21</lastmod>'));
  assert.doesNotMatch(sitemap, /a0009|a0010/);
  assert.deepEqual(stored.catalog.articles.slice(0, 8), baseline.articles);
  for (const original of baseline.articles) assert.ok(sitemap.includes(articlePath(original)));
  const publicData = JSON.parse((await request('catalog')).body);
  assert.ok(!('revisions' in publicData));
  assert.ok(!('history' in publicData));

  t.mock.timers.setTime(new Date('2026-12-22T06:00:00Z').getTime());
  draft.revision++;
  article.revision = draft.revision;
  draft.document.description = 'Ringkasan yang diperbarui untuk pengujian.';
  assert.equal((await request('', article, true)).statusCode, 200);
  assert.equal((await request('', article, true)).statusCode, 200);
  await Promise.all(deferred);
  assert.equal(writes, 2);
  assert.equal(notifications.length, 2);
  assert.deepEqual(notifications[1].urlList, notifications[0].urlList);
  assert.equal((await status()).identity.datePublished, beforeWithdrawal.identity.datePublished);
  beforeWithdrawal = await status();
  assert.ok((await request('/sitemap.xml')).body.includes(canonical + '</loc><lastmod>2026-12-22</lastmod>'));

  const withdrawal = { operation: 'unpublish', articleId: id };
  assert.equal((await request('', withdrawal, true)).statusCode, 403);
  role = 'admin';
  assert.equal((await request('', withdrawal, true)).statusCode, 200);
  assert.equal((await request('', withdrawal, true)).statusCode, 200);
  assert.equal(writes, 3);
  await Promise.all(deferred);
  assert.equal(notifications.length, 3);
  assert.deepEqual(notifications[2].urlList, notifications[0].urlList);
  assert.deepEqual(warnings.mock.calls.map(call => JSON.parse(call.arguments[0]).outcome), ['rejected', 'request_failed']);
  assert.doesNotMatch(JSON.stringify(warnings.mock.calls.map(call => call.arguments)), new RegExp(key));
  assert.equal(JSON.parse(reports.mock.calls[0].arguments[0]).outcome, 'verification_pending');
  assert.deepEqual(await status(), { published: false, identity: beforeWithdrawal.identity });
  const retired = await request(canonical);
  assert.equal(retired.statusCode, 404);
  assert.doesNotMatch(retired.body, /Isi artikel fiktur/);
  for (const path of ['/articles', '/authors/red-fitness', '/sitemap.xml', 'catalog']) {
    assert.ok(!(await request(path)).body.includes('panduan-latihan-fiktur'), path);
  }
  draft.document.keywordSlug = 'wrong-canonical';
  assert.equal((await request('', article, true)).statusCode, 422);
  draft.document.keywordSlug = beforeWithdrawal.identity.keywordSlug;
  assert.equal((await request('', article, true)).statusCode, 200);
  assert.deepEqual(await status(), beforeWithdrawal);
  assert.equal((await request(canonical)).statusCode, 200);
  assert.equal(writes, 4);

  // Removing a linked launch article still leaves the remaining articles renderable.
  assert.equal((await request('', { operation: 'unpublish', articleId: 'a0001' }, true)).statusCode, 200);
  const linkedArticle = await request(articlePath(baseline.articles[7]));
  assert.equal(linkedArticle.statusCode, 200);
  assert.ok(!linkedArticle.body.includes(`href="${articlePath(baseline.articles[0])}"`));
  assert.equal(stored.catalog.articles.find(item => item.articleId === 'a0008').body, baseline.articles[7].body);
  await Promise.all(deferred);
  assert.equal(notifications.length, 5);
});

test('IndexNow verification is read-only, production-only and fail-closed for missing configuration', async () => {
  const key = 'b'.repeat(32);
  for (const [VERCEL_ENV, INDEXNOW_KEY, expected] of [
    ['production', key, 200], ['preview', key, 404], ['production', undefined, 404], ['production', 'bad key', 404],
  ]) {
    const handler = createEditorialHandler({ environment: { VERCEL_ENV, INDEXNOW_KEY } });
    for (const method of ['GET', 'HEAD', 'POST']) {
      const response = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(value) { this.body = value; } };
      await handler({ method, url: '/api/editorial?path=/indexnow-key.txt', headers: {} }, response);
      assert.equal(response.statusCode, method === 'POST' ? 405 : expected);
      assert.equal(response.headers['X-Robots-Tag'], 'noindex');
      assert.equal(response.headers['Cache-Control'], 'no-store');
      if (method === 'HEAD') assert.equal(response.body, undefined);
      else if (expected !== 200 || method === 'POST') assert.ok(!response.body.includes(key));
      else {
        assert.equal(response.headers['Content-Type'], 'text/plain; charset=utf-8');
        assert.equal(response.body, key);
      }
    }
  }
});

test('anonymous version checks keep two warm instances fresh across publication changes and recovery', async t => {
  const path = articlePath(baseline.articles[0]);
  const current = structuredClone(baseline);
  let version = 1;
  let updated_at = '2026-12-17T00:00:00Z';
  let reads = { version: 0, full: 0 };
  let fault;
  const environment = {
    EDITORIAL_RUNTIME_ENABLED: 'true', EDITORIAL_RUNTIME_SERVICE_KEY: 'fixture-service-role',
    VITE_SUPABASE_URL: 'https://fixture.invalid',
  };
  const warn = t.mock.method(console, 'warn', () => {});
  const fetcher = async (url, options) => {
    const select = new URL(url).searchParams.get('select');
    if (select === 'version,updated_at') {
      reads.version++;
      if (fault === 'timeout') await delay(5000, undefined, { signal: options.signal });
      if (fault === 'version') return new Response(null, { status: 503 });
      return Response.json([{ version, updated_at }]);
    }
    assert.ok(['version,catalog', 'version,updated_at,catalog'].includes(select));
    reads.full++;
    if (fault === 'catalog') return new Response(null, { status: 503 });
    return Response.json([{ version, updated_at, catalog: current }]);
  };
  const worker = () => createEditorialHandler({ environment, fetcher, shell: () => readFileSync('index.html', 'utf8') });
  const first = worker();
  const second = worker();
  async function get(handler, path, method = 'GET', headers = {}) {
    const res = { headers: {}, setHeader(name, value) { this.headers[name] = value; }, end(body) { this.body = body; } };
    await handler({ method, url: '/api/editorial?' + new URLSearchParams({ path }), headers }, res);
    return res;
  }
  for (const handler of [first, second]) {
    for (const path of ['/articles', '/sitemap.xml', '/authors/red-fitness', 'catalog']) {
      const result = await get(handler, path);
      assert.equal(result.statusCode, 200);
      assert.equal(result.headers['Cache-Control'], 'no-store');
    }
  }
  assert.deepEqual(reads, { version: 8, full: 2 });

  for (const headers of [{ authorization: 'Bearer fixture-user' }, { cookie: 'session=fixture' }]) {
    const result = await get(first, 'catalog', 'GET', headers);
    assert.equal(result.statusCode, 200);
    assert.match(result.headers['Server-Timing'], /bypass/);
    assert.equal(result.headers['X-Robots-Tag'], 'noindex');
  }
  assert.deepEqual(reads, { version: 8, full: 4 });
  const head = await get(first, path, 'HEAD');
  assert.equal(head.statusCode, 200);
  assert.equal(head.body, undefined);
  assert.match(head.headers['Server-Timing'], /hit/);

  const original = current.articles[0];
  original.dateModified = '2026-12-18';
  version++;
  const sitemap = await get(first, '/sitemap.xml');
  assert.ok(sitemap.body.includes(path + '</loc><lastmod>2026-12-18</lastmod>'));
  assert.match(sitemap.headers['Server-Timing'], /miss/);
  // A restored database can reuse a numeric version with a new commit time.
  updated_at = '2026-12-18T00:00:00Z';
  current.articles.shift();
  current.history[original.articleId] = original;
  for (const handler of [first, second]) {
    const result = await get(handler, path);
    assert.equal(result.statusCode, 404);
    assert.match(result.body, /noindex/);
    for (const route of ['/sitemap.xml', '/articles', '/authors/red-fitness', 'catalog']) {
      assert.ok(!(await get(handler, route)).body.includes(original.keywordSlug));
    }
  }

  for (const outage of ['version', 'catalog', 'timeout']) {
    version++;
    fault = outage;
    const unavailable = await get(first, 'catalog');
    assert.equal(unavailable.statusCode, 503);
    assert.equal(unavailable.headers['Cache-Control'], 'no-store');
    assert.doesNotMatch(unavailable.body, /articles|fixture-service-role/);
    fault = undefined;
    assert.equal((await get(first, 'catalog')).statusCode, 200);
  }
  assert.equal(warn.mock.callCount(), 3);
  assert.ok(warn.mock.calls.every(call => JSON.parse(call.arguments[0]).status === 503));
  const priorReads = { ...reads };
  assert.equal((await get(first, '/articles/unlisted')).statusCode, 404);
  assert.deepEqual(reads, priorReads);
});
