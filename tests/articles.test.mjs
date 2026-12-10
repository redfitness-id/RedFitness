import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { articlePath, articles, rubrics } from '../src/content/articles/index.mjs';
import { authorPath, authors, getAuthor } from '../src/content/articles/authors.mjs';
import { articleLinks, articlesByAuthor, buildLinkCoverage, commercialGuides, relatedArticleIds } from '../src/content/articles/graph.mjs';
import { editorialSchema } from '../src/seo/editorial-schema.mjs';
import { SITE_ORIGIN, getPublicMetadata, publicPaths } from '../src/seo/routes.mjs';

test('editorial catalog has distinct routes and search targets across the launch rubrics', () => {
  assert.deepEqual(new Set(articles.map(article => article.rubric)), new Set(Object.keys(rubrics)));
  for (const field of ['slug', 'title', 'primaryKeyword', 'description']) {
    assert.equal(new Set(articles.map(article => article[field])).size, articles.length, field);
  }
  for (const article of articles) {
    const path = articlePath(article.slug);
    assert.match(article.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(getPublicMetadata(article.pillarPage), path);
    assert.ok(existsSync(new URL('../public' + article.image, import.meta.url)), path);
    assert.ok(article.body.trim().split(/\s+/).length >= 260, path);
    assert.ok(article.directAnswer.trim().split(/\s+/).length < 65, path);
    assert.equal(getPublicMetadata(path.toUpperCase() + '/').article, article);
    assert.equal(getPublicMetadata(path).language, 'id');
  }
});

test('editorial graph has valid distinct links and contextual coverage for every article', () => {
  const coverage = buildLinkCoverage(publicPaths());
  assert.equal(coverage.articleCount, articles.length);
  assert.equal(coverage.authorCount, Object.keys(authors).length);
  assert.equal(coverage.commercialGuideCount, Object.keys(commercialGuides).length);
  assert.deepEqual(coverage.orphanArticles, []);
  assert.ok(coverage.articles.every(article => article.related.length && article.contextualInbound > 0));
  assert.ok(coverage.articles.some(article => article.selection === 'ranked'));
  assert.ok(coverage.articles.some(article => article.selection === 'curated'));
  const ranked = articles.find(article => article.slug === 'rencana-gym-minggu-pertama-untuk-pemula');
  assert.deepEqual(relatedArticleIds(ranked), ['catatan-latihan-dan-hari-istirahat']);
  assert.deepEqual(relatedArticleIds({ ...ranked, relatedArticleIds: [] }), []);
  assert.deepEqual(relatedArticleIds({ ...ranked, relatedArticleIds: ['persiapan-reformer-pilates-pertama'] }),
    ['persiapan-reformer-pilates-pertama']);
  assert.throws(() => buildLinkCoverage(publicPaths().filter(path => path !== '/timetable')), /Invalid editorial link/);
});

test('article bylines and profile schema share the verified Organization identity', () => {
  const profile = getPublicMetadata(authorPath('red-fitness'));
  const author = getAuthor('RED-FITNESS');
  assert.equal(profile.author, author);
  assert.equal(profile.language, 'id');
  assert.equal(articlesByAuthor(author).length, articles.length);
  const identity = editorialSchema(profile).mainEntity;
  assert.equal(identity['@type'], 'Organization');
  assert.equal(identity.url, SITE_ORIGIN + '/authors/red-fitness');
  assert.equal(identity.logo, SITE_ORIGIN + '/assets/Asset%201.webp');
  assert.ok(existsSync(new URL('../public' + author.image, import.meta.url)));
  assert.equal(editorialSchema(profile)['@type'], 'ProfilePage');
  for (const article of articles) {
    const schema = editorialSchema(getPublicMetadata(articlePath(article.slug)));
    assert.equal(schema['@type'], 'Article');
    assert.deepEqual(schema.author, identity);
    assert.equal(schema.publisher['@id'], identity['@id']);
    assert.equal(articleLinks(article).author, author);
    for (const field of ['datePublished', 'dateModified', 'reviewedBy']) assert.equal(schema[field], undefined);
  }
  assert.equal(getPublicMetadata('/authors/unknown'), undefined);
});
