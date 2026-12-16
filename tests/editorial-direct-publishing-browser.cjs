const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:4261';
const id = '44444444-4444-4444-8444-444444444444';
const requestId = '12345678-1234-1234-1234-123456789abc';

(async () => {
  const { articles } = await import('../src/content/articles/index.mjs');
  const { articleId, ...document } = articles[0];
  const browser = await chromium.launch({ executablePath: process.env.CMS_CHROMIUM_PATH || '/usr/bin/chromium' });
  try {
    for (const role of ['editor', 'publisher', 'admin']) {
      const context = await browser.newContext();
      await context.addInitScript(({ id }) => {
        const payload = btoa(JSON.stringify({ sub: id, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 }));
        localStorage.setItem('sb-fixture-auth-token', JSON.stringify({
          access_token: 'eyJhbGciOiJIUzI1NiJ9.' + payload + '.fixture',
          refresh_token: 'fixture', expires_at: Math.floor(Date.now() / 1000) + 3600,
          user: { id, aud: 'authenticated' },
        }));
      }, { id });
      let release = null;
      let attempts = 0;
      let requestedOperation;
      await context.route('**/*', route => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin === base) return route.continue();
        if (url.origin !== 'https://fixture.invalid') return route.abort();
        const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        const done = (json, status = 200) => route.fulfill({ json, status, headers: cors });
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (url.pathname.endsWith('/admin_profiles')) return done(role === 'admin' ? { role } : null);
        if (url.pathname.endsWith('/editorial_role')) return done(role);
        if (url.pathname.endsWith('/editorial_articles')) return done({ article_id: articleId, document, revision: 2, status: 'review' });
        if (url.pathname.endsWith('/editorial_authors')) return done([{ author_id: 'red-fitness', document: { name: 'RED FITNESS' } }]);
        if (url.pathname.endsWith('/editorial_release_requests')) return done(release);
        if (url.pathname.endsWith('/editorial-publish')) {
          const body = req.postDataJSON();
          assert.equal(body.articleId, articleId);
          assert.equal(body.operation, requestedOperation);
          assert.equal(body.revision, 2);
          assert.equal(body.base, 'repository-v3');
          attempts += 1;
          release = {
            id: requestId, article_id: articleId, operation: body.operation, expected_revision: 2,
            automation_state: attempts === 1 ? 'queued' : 'running', outcome: 'pending', feedback: null,
          };
          return attempts === 1 ? done({ message: 'Request queued. Retry to start publishing.' }, 502) : done(release, 202);
        }
        return route.abort();
      });
      const page = await context.newPage();
      await page.goto(base + '/rf-admin/articles/a0001/edit');
      await page.getByText('Edit a0001', { exact: true }).waitFor();
      await page.getByText('Public: Published', { exact: true }).waitFor();
      const publish = page.getByRole('button', { name: 'Publish update', exact: true });
      const unpublish = page.getByRole('button', { name: 'Unpublish article', exact: true });
      assert.equal(await publish.count(), role === 'editor' ? 0 : 1);
      assert.equal(await unpublish.count(), role === 'admin' ? 1 : 0);
      if (role === 'publisher' || role === 'admin') {
        requestedOperation = role === 'admin' ? 'unpublish' : 'publish';
        await (role === 'admin' ? unpublish : publish).click();
        await page.getByRole('button', { name: 'Confirm release' }).click();
        await page.getByText('Request queued. Retry to start publishing.').waitFor();
        await page.getByRole('button', { name: 'Retry release' }).click();
        await page.getByRole('button', { name: 'Confirm release' }).click();
        await page.getByText('Publishing', { exact: true }).last().waitFor();
        assert.equal(await page.getByText('Production verified', { exact: true }).count(), 0);
        release.automation_state = 'deployed';
        await page.getByText('Production verified. Reload to see the current release details.').waitFor();
        assert.equal(attempts, 2);
      }
      await context.close();
      console.log('PASS isolated publishing UI', role);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
