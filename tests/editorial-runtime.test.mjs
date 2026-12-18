import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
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

test('runtime public reads and atomic publication use an isolated published catalog', async () => {
  let stored;
  let role = 'publisher';
  let conflicts = false;
  let writes = 0;
  const mockFetch = async (url, options) => {
    const path = new URL(url).pathname;
    if (path === '/auth/v1/user') return Response.json({ id: actor });
    if (path.endsWith('/editorial_role')) return Response.json(role);
    if (path.endsWith('/editorial_public_catalog')) {
      assert.equal(options.headers.authorization, 'Bearer fixture-service-role');
      return Response.json(stored ? [stored] : []);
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
      stored = { version: body.p_version + 1, catalog: body.p_catalog };
      writes += 1;
      return Response.json(true);
    }
    throw new Error('Unexpected outbound path');
  };
  const handler = createEditorialHandler({
    environment: {
      EDITORIAL_RUNTIME_ENABLED: 'true', EDITORIAL_RUNTIME_SERVICE_KEY: 'fixture-service-role',
      VITE_SUPABASE_URL: 'https://fixture.invalid',
    },
    fetcher: mockFetch, shell: () => readFileSync('index.html', 'utf8'),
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

  assert.deepEqual(JSON.parse((await request('', article, true)).body), { path: canonical });
  assert.equal((await request('', article, true)).statusCode, 200);
  assert.equal(writes, 1);
  const beforeWithdrawal = await status();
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
  assert.ok(hub.indexOf(canonical) < hub.indexOf(articlePath(baseline.articles[0])));
  assert.match(hub, /<img src="\/assets\/background\/home\/9\.webp" alt="" loading="lazy" class="editorial-card-cover"/);
  assert.match((await request('/authors/red-fitness')).body, /Panduan Latihan Fiktur/);
  const sitemap = (await request('/sitemap.xml')).body;
  assert.ok(sitemap.includes(canonical));
  assert.doesNotMatch(sitemap, /a0009|a0010/);
  assert.deepEqual(stored.catalog.articles.slice(0, 8), baseline.articles);
  for (const original of baseline.articles) assert.ok(sitemap.includes(articlePath(original)));
  const publicData = JSON.parse((await request('catalog')).body);
  assert.ok(!('revisions' in publicData));
  assert.ok(!('history' in publicData));

  const withdrawal = { operation: 'unpublish', articleId: id };
  assert.equal((await request('', withdrawal, true)).statusCode, 403);
  role = 'admin';
  assert.equal((await request('', withdrawal, true)).statusCode, 200);
  assert.equal((await request('', withdrawal, true)).statusCode, 200);
  assert.equal(writes, 2);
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
  assert.equal(writes, 3);

  // Removing a linked launch article still leaves the remaining articles renderable.
  assert.equal((await request('', { operation: 'unpublish', articleId: 'a0001' }, true)).statusCode, 200);
  const linkedArticle = await request(articlePath(baseline.articles[7]));
  assert.equal(linkedArticle.statusCode, 200);
  assert.ok(!linkedArticle.body.includes(`href="${articlePath(baseline.articles[0])}"`));
  assert.equal(stored.catalog.articles.find(item => item.articleId === 'a0008').body, baseline.articles[7].body);

});
