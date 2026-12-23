import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { articlePath, articles, rubrics } from '../src/content/articles/index.mjs';
import { authorPath, authors, getAuthor } from '../src/content/articles/authors.mjs';
import { articleLinks, articlesByAuthor, buildLinkCoverage, commercialGuides, relatedArticleIds } from '../src/content/articles/graph.mjs';
import { isEditorialImage } from '../src/content/articles/editorial-draft.mjs';
import { editorialUpdate } from '../src/content/articles/dates.mjs';
import { articleRedirects } from '../src/content/articles/redirects.mjs';
import { articleAnalytics } from '../src/content/articles/identity.mjs';
import { articleBreadcrumbs } from '../src/content/articles/breadcrumbs.mjs';
import { renderEditorialHtml } from '../scripts/prerender-editorial.mjs';
import { readFileSync } from 'node:fs';
import { breadcrumbSchema, editorialSchema } from '../src/seo/editorial-schema.mjs';
import { SITE_ORIGIN, buildSitemap, getPublicMetadata, publicPaths } from '../src/seo/routes.mjs';

test('editorial catalog has distinct routes and search targets across the launch rubrics', () => {
  assert.deepEqual(new Set(articles.map(article => article.rubric)), new Set(Object.keys(rubrics)));
  for (const field of ['articleId', 'title', 'primaryKeyword', 'description']) {
    assert.equal(new Set(articles.map(article => article[field])).size, articles.length, field);
  }
  for (const article of articles) {
    const path = articlePath(article);
    assert.match(article.keywordSlug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(getPublicMetadata(article.pillarPage), path);
    assert.ok(isEditorialImage(article.image), path);
    if (article.image.startsWith('/')) assert.ok(existsSync(new URL('../public' + article.image, import.meta.url)), path);
    assert.ok(article.body.trim().length > 0, path);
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
  const ranked = articles.find(article => article.articleId === 'a0006');
  assert.deepEqual(relatedArticleIds({ ...ranked, relatedArticleIds: [] }), []);
  assert.deepEqual(relatedArticleIds({ ...ranked, relatedArticleIds: ['a0004'] }),
    ['a0004']);
  assert.throws(() => buildLinkCoverage(publicPaths().filter(path => path !== '/timetable')), /Invalid editorial link/);
});

test('article bylines and profile schema share the verified Organization identity', () => {
  const profile = getPublicMetadata(authorPath('red-fitness'));
  const author = getAuthor('RED-FITNESS');
  assert.equal(profile.author, author);
  assert.equal(profile.language, 'id');
  assert.equal(articlesByAuthor(author).length, articles.filter(article => article.authorId === 'red-fitness').length);
  const identity = editorialSchema(profile).mainEntity;
  assert.equal(identity['@type'], 'Organization');
  assert.equal(identity.url, SITE_ORIGIN + '/authors/red-fitness');
  assert.equal(identity.logo, SITE_ORIGIN + '/assets/Asset%201.webp');
  assert.ok(existsSync(new URL('../public' + author.image, import.meta.url)));
  assert.equal(editorialSchema(profile)['@type'], 'ProfilePage');
  for (const article of articles) {
    const schema = editorialSchema(getPublicMetadata(articlePath(article)));
    assert.equal(schema['@type'], 'Article');
    const byline = articleLinks(article).author;
    assert.deepEqual(schema.author, editorialSchema(getPublicMetadata(authorPath(byline.slug))).mainEntity);
    assert.equal(schema.publisher['@id'], identity['@id']);
    assert.equal(schema.datePublished, article.datePublished);
    assert.equal(schema.dateModified, editorialUpdate(article));
    assert.equal(schema.reviewedBy, undefined);
  }
  assert.equal(getPublicMetadata('/authors/unknown'), undefined);
});

test('permanent redirects and analytics IDs use the article catalog independently of editorial titles and rubrics', () => {
  const redirects = articleRedirects();
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(vercel.redirects.filter(rule => rule.source.startsWith('/articles/')), redirects);
  assert.equal(new Set(redirects.map(redirect => redirect.source)).size, redirects.length);
  for (const { source, destination, permanent } of redirects) {
    assert.equal(permanent, true);
    assert.equal(getPublicMetadata(source), undefined);
    assert.ok(getPublicMetadata(destination)?.article);
  }
  const article = articles[0];
  const edited = { ...article, title: 'Title change', rubric: 'training', primaryKeyword: 'different keyword' };
  assert.equal(articlePath(edited), articlePath(article));
  assert.deepEqual(articleAnalytics(article), {
    article_id: 'a0001', article_rubric: 'gym-membership', article_slug: article.keywordSlug,
    content_type: 'article', article_author: 'red-fitness',
  });
  assert.equal(articleAnalytics(edited).article_id, article.articleId);
  assert.equal(articleAnalytics(edited).article_rubric, 'personal-training');
  assert.deepEqual(breadcrumbSchema(article).itemListElement.map(item => item.item),
    articleBreadcrumbs(article).map(crumb => SITE_ORIGIN + crumb.path));
});

test('verified date fixtures stay consistent across semantic HTML, schema and sitemap', async () => {
  const article = articles[0];
  const path = articlePath(article);
  const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { datePublished, dateModified } = article;
  try {
    article.datePublished = '2026-01-03';
    article.dateModified = article.datePublished;
    let html = await renderEditorialHtml(shell, path);
    assert.match(html, /Diterbitkan: <time dateTime="2026-01-03">3 Januari 2026<\/time>/i);
    assert.match(html, /"datePublished":"2026-01-03"/);
    assert.doesNotMatch(html, /dateModified|Terakhir diperbarui/);
    assert.ok(buildSitemap().includes(`<loc>${SITE_ORIGIN}${path}</loc><lastmod>2026-01-03</lastmod>`));

    article.dateModified = '2026-01-08';
    html = await renderEditorialHtml(shell, path);
    assert.match(html, /Terakhir diperbarui: <time dateTime="2026-01-08">8 Januari 2026<\/time>/i);
    assert.match(html, /"dateModified":"2026-01-08"/);
    assert.ok(buildSitemap().includes(`<loc>${SITE_ORIGIN}${path}</loc><lastmod>2026-01-08</lastmod>`));
  } finally {
    if (datePublished === undefined) delete article.datePublished;
    else article.datePublished = datePublished;
    if (dateModified === undefined) delete article.dateModified;
    else article.dateModified = dateModified;
  }
});
