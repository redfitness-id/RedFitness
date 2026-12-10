import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { articlePath, articles, getArticle, rubrics } from '../src/content/articles/index.mjs';
import { getPublicMetadata } from '../src/seo/routes.mjs';

test('editorial catalog has distinct routes and search targets across the launch rubrics', () => {
  assert.deepEqual(new Set(articles.map(article => article.rubric)), new Set(Object.keys(rubrics)));
  for (const field of ['slug', 'title', 'keyword', 'description']) {
    assert.equal(new Set(articles.map(article => article[field])).size, articles.length, field);
  }
  for (const article of articles) {
    const path = articlePath(article.slug);
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(['membership', 'clubs', 'training', 'pilates'].includes(article.destination), path);
    assert.ok(existsSync(new URL('../public' + article.image, import.meta.url)), path);
    assert.ok(article.body.trim().split(/\s+/).length >= 260, path);
    assert.equal(getPublicMetadata(path.toUpperCase() + '/').article, article);
    assert.equal(getPublicMetadata(path).language, 'id');
  }
});

test('related articles and editorial links resolve to public pages', () => {
  for (const article of articles) {
    assert.ok(article.related.length >= 2);
    assert.equal(new Set(article.related).size, article.related.length);
    for (const slug of article.related) {
      assert.notEqual(slug, article.slug);
      assert.ok(getArticle(slug), slug);
    }
    for (const [, href] of article.body.matchAll(/\]\(([^)]+)\)/g)) {
      assert.ok(href.startsWith('/'), href);
      assert.ok(getPublicMetadata(href), href);
    }
  }
});
