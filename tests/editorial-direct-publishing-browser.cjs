const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.env.CMS_TEST_URL || 'http://127.0.0.1:4261').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const runtime = process.env.CMS_RUNTIME === 'true';
const id = '44444444-4444-4444-8444-444444444444';
const requestId = '12345678-1234-1234-1234-123456789abc';

(async () => {
  const { articles } = await import('../src/content/articles/index.mjs');
  const { articleId: starterId, ...document } = articles[0];
  const articleId = runtime ? 'a0011' : starterId;
  const identity = { rubricSlug: document.rubricSlug, keywordSlug: 'locked-runtime-keyword', datePublished: '2026-12-17' };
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
      let published = false;
      let created;
      await context.route('**/*', route => {
        const req = route.request();
        const url = new URL(req.url());
        if (runtime && url.origin === base && url.pathname === '/api/editorial') {
          if (url.searchParams.get('path') === 'catalog') {
            if (role === 'editor') return route.fulfill({ status: 503, json: {} });
            // The boot catalog omits the article being edited and includes a separate live comparison.
            const comparison = { ...articles[0], articleId: 'a0012', keywordSlug: 'panduan-latihan-pembanding',
              title: 'Panduan Latihan Pembanding', primaryKeyword: 'Panduan Latihan Baru' };
            return route.fulfill({ json: { articles: [...articles, comparison], authors: {} } });
          }
          if (url.searchParams.get('path') === 'status') {
            assert.equal(url.searchParams.get('id'), articleId);
            assert.match(req.headers().authorization, /^Bearer /);
            return route.fulfill({ json: { published, identity: attempts ? identity : null } });
          }
          const { articleId: target, revision, operation } = req.postDataJSON();
          assert.equal(target, articleId);
          assert.equal(revision, 2);
          assert.equal(role === 'admin' || (role === 'publisher' && operation === 'publish'), true);
          assert.equal(operation, published ? 'unpublish' : 'publish');
          attempts += 1;
          published = operation === 'publish';
          return route.fulfill({ json: {} });
        }
        if (url.origin === base) return route.continue();
        if (url.origin !== 'https://fixture.invalid') return route.abort();
        const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
        const done = (json, status = 200) => route.fulfill({ json, status, headers: cors });
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        if (url.pathname.endsWith('/admin_profiles')) return done(role === 'admin' ? { role } : null);
        if (url.pathname.endsWith('/editorial_role')) return done(role);
        if (url.pathname.endsWith('/editorial_articles')) {
          if (req.method() !== 'GET') {
            const next = req.postDataJSON();
            assert.equal(next.document.keywordSlug, 'panduan-latihan-baru');
            assert.equal(next.document.primaryKeyword, 'Panduan Latihan Baru');
            assert.deepEqual(next.document.secondaryKeywords, []);
            assert.equal(next.document.topicCluster, 'gym-membership');
            assert.equal(next.document.directAnswer, '');
            assert.equal(next.document.image, '');
            created = { ...next, article_id: articleId, revision: (created?.revision ?? 0) + 1 };
            return done(created);
          }
          return done(created ?? { article_id: articleId, document, revision: 2, status: 'review' });
        }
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
      await page.setViewportSize(role === 'editor' ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      const edit = base + '/rf-admin/articles/' + articleId + '/edit';
      if (runtime) {
        await page.goto(base + '/rf-admin/articles/new');
        await page.getByRole('heading', { name: 'New article' }).waitFor();
        for (const hidden of ['Primary keyword', 'Secondary keywords', 'Topic cluster', 'Search intent']) {
          assert.equal(await page.getByLabel(hidden).count(), 0);
        }
        const advanced = page.getByRole('button', { name: 'Advanced SEO' });
        assert.equal(await advanced.count(), role === 'admin' ? 1 : 0);
        if (role === 'admin') {
          assert.equal(await advanced.getAttribute('aria-expanded'), 'false');
          await advanced.click();
          await page.getByLabel('Meta description override (optional)').fill('Deskripsi pencarian.');
          await advanced.click();
        }
        await page.getByLabel('Article title').fill('Panduan Latihan Baru');
        await page.getByLabel('Excerpt', { exact: true }).fill('Ringkasan untuk pengujian.');
        await page.locator('[contenteditable=true]').fill('Isi artikel untuk pengujian.');
        await page.getByRole('button', { name: 'Editorial quality suggestions' }).click();
        await page.getByText('Add a direct answer that readers can use on its own.', { exact: true }).waitFor();
        await page.getByText('Use descriptive section headings (H2) where they help readers scan the answer.', { exact: true }).waitFor();
        await page.getByText(role === 'editor' ? 'Published catalog unavailable.' : 'Primary keyword matches a0012', { exact: false }).waitFor();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        if (role === 'admin' && process.env.CMS_EDITOR_SCREENSHOT) {
          await page.setViewportSize({ width: 1440, height: 1000 });
          await page.screenshot({ path: process.env.CMS_EDITOR_SCREENSHOT, fullPage: true });
        }
        await page.getByRole('button', { name: 'Save draft' }).click();
        await page.getByText('Draft saved.', { exact: true }).waitFor();
        assert.equal(created.status, 'draft');
        await page.getByRole('button', { name: 'Save for review' }).click();
        await page.getByText('Saved for review.', { exact: true }).waitFor();
        assert.equal(created.status, 'review');
        assert.equal(created.document.metaDescription, role === 'admin' ? 'Deskripsi pencarian.' : undefined);
        assert.equal(created.revision, 2);
      }
      await page.goto(edit);
      await page.getByText('Edit ' + articleId, { exact: true }).waitFor();
      if (runtime) {
        await page.getByText('Public: Unpublished', { exact: true }).waitFor();
        const publish = page.getByRole('button', { name: 'Publish article', exact: true });
        const unpublish = page.getByRole('button', { name: 'Unpublish article', exact: true });
        const slug = page.getByLabel('URL keyword');
        assert.equal(await publish.count(), role === 'editor' ? 0 : 1);
        if (role !== 'editor') {
          await publish.click();
          await page.getByRole('button', { name: 'Confirm release' }).click();
          await page.getByText('Public: Published', { exact: true }).waitFor();
          await page.goto(edit);
          await page.getByText('Public: Published', { exact: true }).waitFor();
          await slug.waitFor();
          assert.equal(await slug.isDisabled(), true);
          assert.equal(await slug.inputValue(), identity.keywordSlug);
          assert.equal(await unpublish.count(), role === 'admin' ? 1 : 0);
          if (role === 'admin') {
            await unpublish.click();
            await page.getByRole('button', { name: 'Confirm release' }).click();
            await page.getByText('Public: Unpublished', { exact: true }).waitFor();
            assert.equal(await slug.isDisabled(), true);
            assert.equal(await slug.inputValue(), identity.keywordSlug);
            await publish.click();
            await page.getByRole('button', { name: 'Confirm release' }).click();
            await page.getByText('Public: Published', { exact: true }).waitFor();
            assert.equal(await slug.inputValue(), identity.keywordSlug);
          }
        }
        await context.close();
        console.log('PASS isolated runtime publishing UI', role);
        continue;
      }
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
