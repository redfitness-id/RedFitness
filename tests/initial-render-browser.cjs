const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = new URL(process.env.ARTICLES_TEST_URL || 'http://127.0.0.1:4314').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));

(async () => {
  const { articles, articlePath } = await import('../src/content/articles/index.mjs');
  const { authors } = await import('../src/content/articles/authors.mjs');
  const dynamic = { ...articles[0], articleId: 'a9999', keywordSlug: 'runtime-fixture', title: 'Runtime browser fixture' };
  const catalog = { articles: [...articles, dynamic], authors };
  const browser = await chromium.launch({ executablePath: process.env.ARTICLES_CHROMIUM_PATH });
  try {
    for (const path of ['/', '/membership', '/clubs']) {
      const page = await browser.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      let release;
      let requests = 0;
      const hold = new Promise(resolve => { release = resolve; });
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.pathname === '/api/editorial' && url.searchParams.get('path') === 'catalog') {
          requests += 1;
          await hold;
          return route.fulfill({ json: catalog });
        }
        if (url.hostname === 'fixture.invalid') {
          const object = route.request().headers().accept?.includes('vnd.pgrst.object');
          return route.fulfill({
            headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
            json: object ? null : [],
          });
        }
        return url.origin === origin ? route.continue() : route.abort();
      });
      try {
        await page.goto(origin + path + '?gtm_debug=1&gtm_preview=env-fixture&gtm_auth=fixture&utm_source=google', { waitUntil: 'domcontentloaded' });
        // The request remains unresolved until after the real React content is visible.
        await page.locator('#root header').waitFor({ timeout: 3000 });
        await page.locator('#root main h1').waitFor({ timeout: 3000 });
        assert.equal(requests, 1);
        assert.equal(await page.locator('.commercial-static').count(), 0);
        if (path === '/membership') {
          const editorialLink = page.locator('footer').getByRole('link', { name: 'Artikel', exact: true });
          await editorialLink.click({ noWaitAfter: true });
          assert.equal(new URL(page.url()).pathname, '/membership');
          release();
          await page.getByRole('link', { name: dynamic.title, exact: true }).click();
          await page.waitForURL(origin + articlePath(dynamic));
          await page.getByRole('heading', { name: dynamic.title, exact: true }).waitFor();
          assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),
            'https://www.redfitness.co.id' + articlePath(dynamic));
          assert.equal(requests, 1);
        }
        assert.deepEqual(errors, []);
      } finally {
        release();
        await page.close();
      }
      console.log('PASS React visible while the editorial catalog is pending', path);
    }
    const page = await browser.newPage();
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/editorial') return route.fulfill({ status: 503, json: {} });
      return url.origin === origin ? route.continue() : route.abort();
    });
    const canonicalPath = articlePath(articles[0]);
    await page.goto(origin + canonicalPath, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('.editorial-static h1').textContent(), articles[0].title);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://www.redfitness.co.id' + canonicalPath);
    await page.close();
    console.log('PASS catalog failure preserves the server-rendered article and canonical');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
