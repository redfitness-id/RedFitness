const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.env.ARTICLES_TEST_URL || 'http://127.0.0.1:4199').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));

(async () => {
  const { articlePath, articles, getArticle, rubricPath, rubrics } = await import('../src/content/articles/index.mjs');
  const { SITE_ORIGIN } = await import('../src/seo/routes.mjs');
  const { articleLinks, articlesByAuthor, commercialGuides } = await import('../src/content/articles/graph.mjs');
  const browser = await chromium.launch({ executablePath: process.env.ARTICLES_CHROMIUM_PATH });
  try {
    for (const width of [1440, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base) return route.continue();
        if (url.hostname === 'fixture.invalid') {
          return route.fulfill({ json: route.request().headers().accept?.includes('vnd.pgrst.object') ? null : [] });
        }
        return route.abort();
      });
      const page = await context.newPage();
      const open = async path => {
        const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
        await page.locator('.editorial-static').waitFor({ state: 'detached' });
        return response;
      };
      const checkHead = async (path, description) => {
        const canonical = page.locator('link[rel="canonical"]');
        await page.waitForFunction(expected =>
          document.querySelector('link[rel="canonical"]')?.href === expected, SITE_ORIGIN + path);
        assert.equal(await canonical.count(), 1);
        assert.equal(await canonical.getAttribute('href'), SITE_ORIGIN + path);
        assert.equal(await page.locator('meta[name="robots"]').count(), 0);
        assert.equal(await page.locator('html').getAttribute('lang'), 'id');
        if (description) assert.equal(await page.locator('meta[name="description"]').getAttribute('content'), description);
      };
      const noOverflow = async () => {
        assert.ok(await page.locator('main').evaluate(main => main.scrollWidth <= main.clientWidth + 1));
        if (width < 600) {
          const trialTab = await page.getByRole('button', { name: 'AJUKAN FREE TRIAL', exact: true }).boundingBox();
          const heading = await page.locator('main h1').boundingBox();
          const intersects = heading.x < trialTab.x + trialTab.width &&
            trialTab.x < heading.x + heading.width && heading.y < trialTab.y + trialTab.height &&
            trialTab.y < heading.y + heading.height;
          assert.ok(!intersects, 'Article heading must clear the Free Trial tab');
        }
      };
      await open('/articles?utm_source=fixture');
      await checkHead('/articles');
      const cards = page.locator('main article');
      await cards.first().waitFor();
      assert.equal(await cards.count(), articles.length);
      for (const [key, label] of Object.entries(rubrics)) {
        const filter = page.getByRole('group', { name: 'Filter rubrik' }).getByRole('button', { name: label, exact: true });
        await filter.click();
        assert.equal(await filter.getAttribute('aria-pressed'), 'true');
        const expected = articles.filter(article => article.rubric === key);
        assert.deepEqual(await cards.locator('h2').allTextContents(), expected.map(article => article.title));
        assert.equal(new URL(page.url()).pathname + '?rubric=' + new URL(page.url()).searchParams.get('rubric'), rubricPath(key));
      }
      await page.getByRole('button', { name: 'Semua', exact: true }).click();
      assert.equal(await cards.count(), articles.length);
      await noOverflow();
      if (process.env.ARTICLES_QA_DIR) await page.screenshot({ path: `${process.env.ARTICLES_QA_DIR}/hub-${width}.png` });
      for (const article of articles) {
        const path = articlePath(article);
        const response = await open(path + '?utm_source=fixture&email=discard');
        assert.equal(response.status(), 200);
        await checkHead(path, article.description);
        await page.getByRole('heading', { name: article.title, exact: true, level: 1 }).waitFor();
        const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map(JSON.parse);
        assert.equal(schemas.length, 2);
        const schema = schemas.find(entry => entry['@type'] === 'Article');
        const breadcrumbs = schemas.find(entry => entry['@type'] === 'BreadcrumbList');
        assert.equal(breadcrumbs.itemListElement.at(-1).item, SITE_ORIGIN + path);
        assert.equal(await page.locator('meta[property="og:url"]').getAttribute('content'), SITE_ORIGIN + path);
        assert.equal(await page.locator('main nav a').last().getAttribute('href'), rubricPath(article.rubric));
        assert.equal(schema['@type'], 'Article');
        assert.equal(schema.headline, article.title);
        const author = articleLinks(article).author;
        assert.equal(schema.author.url, SITE_ORIGIN + '/authors/' + author.slug);
        assert.equal(await page.locator(`main a[href="/authors/${author.slug}"]`).textContent(), author.name);
        assert.equal(schema.mainEntityOfPage['@id'], SITE_ORIGIN + path);
        const image = page.locator('main article img');
        await image.evaluate(node => node.decode());
        assert.equal(await page.getByRole('region', { name: 'Artikel terkait' }).getByRole('link').count(), articleLinks(article).related.length);
        await noOverflow();
        const { href: destination, label: cta } = articleLinks(article).pillar;
        const link = page.getByRole('link', { name: cta, exact: true });
        assert.equal(await link.getAttribute('href'), destination + '?utm_source=fixture');
        await link.click();
        await page.waitForURL(base + destination + '?utm_source=fixture');
        await page.waitForFunction(() => document.documentElement.lang === 'id');
        const expectedSchema = {
          '/clubs': 'ItemList',
          '/membership': 'Service',
          '/personal-training': 'Service',
          '/pilates-performer': 'Service',
        }[destination];
        await page.waitForFunction(expected => {
          const types = Array.from(document.querySelectorAll('script[type="application/ld+json"]'),
            node => JSON.parse(node.textContent)['@type']);
          return expected ? types.length === 1 && types[0] === expected : types.length === 0;
        }, expectedSchema ?? null);
      }
      await open(articlePath(articles[0]));
      if (process.env.ARTICLES_QA_DIR) {
        await page.getByRole('heading', { level: 1, name: articles[0].title, exact: true }).waitFor();
        await page.screenshot({ path: `${process.env.ARTICLES_QA_DIR}/detail-${width}.png` });
      }
      await page.locator('main nav').getByRole('link', { name: rubrics[articles[0].rubric] }).click();
      await page.waitForURL(base + rubricPath(articles[0].rubric));
      await page.getByRole('group', { name: 'Filter rubrik' }).getByRole('button', { name: rubrics[articles[0].rubric] }).waitFor();
      assert.equal(await page.getByRole('group', { name: 'Filter rubrik' }).getByRole('button', { name: rubrics[articles[0].rubric] }).getAttribute('aria-pressed'), 'true');
      await open(articlePath(articles[0]));
      await page.locator('main a[href="/authors/red-fitness"]').click();
      await page.waitForURL(base + '/authors/red-fitness');
      await checkHead('/authors/red-fitness');
      await page.getByRole('heading', { level: 1, name: 'RED FITNESS', exact: true }).waitFor();
      assert.equal(await page.locator('main a[href^="/articles/"]').count(), articlesByAuthor(articleLinks(articles[0]).author).length);
      await noOverflow();
      if (process.env.ARTICLES_QA_DIR) await page.screenshot({ path: `${process.env.ARTICLES_QA_DIR}/author-${width}.png` });
      for (const [destination, id] of Object.entries(commercialGuides)) {
        await open(destination);
        const promo = page.locator(`main a[href="${articlePath(getArticle(id))}"]`);
        await promo.click();
        await page.waitForURL(base + articlePath(getArticle(id)));
        await checkHead(articlePath(getArticle(id)));
      }
      for (const path of ['/articles/gym-membership/a9999/unknown', '/authors/unknown']) {
        const response = await open(path);
        assert.equal(response.status(), 404, path);
        await page.getByRole('heading', { name: 'Halaman tidak ditemukan' }).waitFor();
        assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex');
        assert.equal(await page.locator('link[rel="canonical"]').count(), 0);
        assert.equal(await page.getByRole('link', { name: 'Panduan Latihan' }).getAttribute('href'), '/articles');
      }
      console.log(`PASS ${width}px: filters, eight article routes, author profile, metadata, schema, graph links, CTAs and unknown slugs`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
