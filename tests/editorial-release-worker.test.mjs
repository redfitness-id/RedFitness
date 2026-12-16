import assert from 'node:assert/strict';
import test from 'node:test';
import { validateRequest, verifyArticleOutput } from '../scripts/editorial-release-worker.mjs';

const id = '12345678-1234-1234-1234-123456789abc';
const path = '/articles/gym-membership/a0009/test-article';
const url = 'https://www.redfitness.co.id' + path;
const request = {
  id, article_id: 'a0009', base_release: 'repository-v3', operation: 'publish',
  expected_revision: 2, outcome: 'pending', automation_state: 'running',
  payload: { article: { articleId: 'a0009' } },
};
const publicBuild = {
  request, path, status: 200, marker: { id },
  html: `<link rel="canonical" href="${url}"><article></article>{"@type":"Article"}{"@type":"BreadcrumbList"}`,
  sitemap: `<loc>${url}</loc>`,
};

test('the worker rejects malformed, withdrawn, and mismatched frozen revisions', () => {
  assert.doesNotThrow(() => validateRequest(request, id));
  for (const change of [{ outcome: 'withdrawn' }, { expected_revision: 0 }, { automation_state: 'failed' },
    { article_id: 'a0002' }, { operation: 'unexpected' }]) {
    assert.throws(() => validateRequest({ ...request, ...change }, id), /Invalid frozen release/);
  }
});

test('verification requires the expected snapshot, canonical article and sitemap entry', () => {
  assert.equal(verifyArticleOutput(publicBuild), true);
  assert.equal(verifyArticleOutput({ ...publicBuild, marker: { id: 'old release' } }), false);
  assert.equal(verifyArticleOutput({ ...publicBuild, status: 500 }), false);
  assert.equal(verifyArticleOutput({ ...publicBuild, sitemap: '' }), false);
  assert.equal(verifyArticleOutput({ ...publicBuild, html: '<article>Old version</article>' }), false);
});

test('unpublish verification rejects stale or indexable content', () => {
  const removed = { ...publicBuild, request: { ...request, operation: 'unpublish' } };
  assert.equal(verifyArticleOutput(removed), false);
  assert.equal(verifyArticleOutput({ ...removed, html: 'Site unavailable', sitemap: '' }), false);
  assert.equal(verifyArticleOutput({ ...removed, html: '<meta name="robots" content="noindex">', sitemap: '' }), true);
});
