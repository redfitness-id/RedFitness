const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = new URL(process.env.ARTICLES_TEST_URL || 'http://127.0.0.1:4199').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));

(async () => {
  const { articles, articlePath, resolveArticleLink, rubricPath } = await import('../src/content/articles/index.mjs');
  const { newestArticles } = await import('../src/content/articles/hub.mjs');
  const { articleRedirects } = await import('../src/content/articles/redirects.mjs');
  const { articleLinks, articlesByAuthor } = await import('../src/content/articles/graph.mjs');
  const { authorPath, authors } = await import('../src/content/articles/authors.mjs');
  const { editorialPaths, getPublicMetadata, publicPaths } = await import('../src/seo/routes.mjs');
  for (const { source, destination } of articleRedirects()) {
    const query = '?utm_source=legacy-fixture';
    const response = await fetch(origin + source + query, { redirect: 'manual' });
    assert.ok([301, 308].includes(response.status), source);
    assert.equal(new URL(response.headers.get('location'), origin).href, origin + destination + query);
    const canonical = await fetch(origin + destination + query, { redirect: 'manual' });
    assert.equal(canonical.status, 200, destination);
    console.log(`PASS HTTP ${response.status} ${source} → ${destination}`);
  }
  const browser = await chromium.launch({ executablePath: process.env.ARTICLES_CHROMIUM_PATH });
  try {
    const context = await browser.newContext({ javaScriptEnabled: false });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    const titleSet = new Set();
    for (const path of editorialPaths()) {
      const response = await page.goto(origin + path + '?utm_source=fixture', { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200, path);
      const metadata = getPublicMetadata(path);
      assert.equal(await page.title(), metadata.title, path);
      assert.equal(await page.locator('title').count(), 1, path);
      assert.equal(await page.locator('meta[name=description]').count(), 1, path);
      assert.equal(await page.locator('meta[name=description]').getAttribute('content'), metadata.description, path);
      assert.deepEqual(await page.locator('link[rel=canonical]').evaluateAll(tags => tags.map(tag => tag.href)), [metadata.canonical], path);
      assert.equal(await page.locator('main h1').count(), 1, path);
      assert.equal(await page.locator('html').getAttribute('lang'), 'id', path);
      titleSet.add(metadata.title);
      const links = await page.locator('main a').evaluateAll(tags => tags.map(tag => tag.getAttribute('href')));
      assert.equal(links.length, new Set(links).size, path);
      for (const link of links.filter(link => link.startsWith('/'))) assert.ok(publicPaths().includes(link.split('?')[0]), link);
      if (metadata.article) {
        const { article } = metadata;
        const related = articleLinks(article).related.map(articlePath);
        assert.equal(await page.locator('main h1').textContent(), article.title, path);
        assert.ok((await page.locator('main article').textContent()).includes(article.directAnswer), path);
        assert.ok(await page.locator('main article h2').count() >= 1, path);
        assert.equal(await page.locator('h1 + p + .editorial-answer').textContent(), article.directAnswer, path);
        assert.ok(links.includes(article.pillarPage), path);
        for (const link of [...article.internalLinkTargets.map(target => resolveArticleLink(target)), ...related]) assert.ok(links.includes(link), link);
        const author = authors[article.authorId];
        assert.ok((await page.locator('main article').textContent()).includes(author.biography));
        assert.ok(links.includes(authorPath(author.slug)), path);
        const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse);
        assert.equal(schemas.length, 2);
        const schema = schemas.find(item => item['@type'] === 'Article');
        const crumbs = schemas.find(item => item['@type'] === 'BreadcrumbList');
        assert.deepEqual(crumbs.itemListElement.map(item => item.position), [1, 2, 3, 4]);
        assert.equal(crumbs.itemListElement[2].item, new URL(rubricPath(article.rubric), metadata.canonical).href);
        assert.equal(await page.locator('main nav a').last().getAttribute('href'), rubricPath(article.rubric));
        assert.equal(crumbs.itemListElement[3].item, metadata.canonical);
        assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), metadata.canonical);
        assert.equal(schema['@type'], 'Article', path);
        assert.equal(schema.headline, article.title, path);
        assert.equal(schema.author.url, new URL(authorPath(author.slug), metadata.canonical).href);
        assert.equal(schema.author['@type'], author.type);
      } else {
        assert.deepEqual(links, (metadata.author ? articlesByAuthor(metadata.author) : newestArticles(articles)).map(articlePath), path);
        const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
        if (metadata.author) {
          assert.equal(schema['@type'], 'ProfilePage');
          assert.equal(schema.mainEntity.url, metadata.canonical);
        } else {
          assert.equal(schema['@type'], 'CollectionPage');
          assert.deepEqual(schema.mainEntity.itemListElement.map(item => item.url),
            links.map(link => new URL(link, metadata.canonical).href));
        }
      }
      console.log(`PASS initial HTML without JavaScript: ${path}`);
    }
    assert.equal(titleSet.size, editorialPaths().length);
    const sitemap = await (await fetch(origin + '/sitemap.xml')).text();
    assert.equal([...sitemap.matchAll(/<loc>/g)].length, publicPaths().length);
    for (const path of editorialPaths()) assert.ok(sitemap.includes(`<loc>${getPublicMetadata(path).canonical}</loc>`));
    for (const { source } of articleRedirects()) assert.ok(!sitemap.includes(`<loc>https://www.redfitness.co.id${source}</loc>`));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
