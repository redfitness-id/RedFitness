const assert = require('node:assert/strict');
const { createHmac } = require('node:crypto');
const { chromium } = require('playwright');

const base = 'http://127.0.0.1:4261';
const rest = 'http://127.0.0.1:4260';
const admin = '11111111-1111-4111-8111-111111111111';
const scheduler = '22222222-2222-4222-8222-222222222222';
const fixtureKey = 'fixture-only-editorial-local-secret-2026';
const token = user => {
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const signed = [encode({ alg: 'HS256', typ: 'JWT' }), encode({ role: 'authenticated', sub: user, exp: Math.floor(Date.now() / 1000) + 3600 })].join('.');
  return signed + '.' + createHmac('sha256', fixtureKey).update(signed).digest('base64url');
};

async function contextFor(browser, user) {
  const context = await browser.newContext({ acceptDownloads: true });
  await context.addInitScript(({ id, key }) => {
    localStorage.setItem('sb-fixture-auth-token', JSON.stringify({
      access_token: key,
      refresh_token: 'test-only',
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      user: { id, email: 'editorial-fixture@example.invalid', aud: 'authenticated' },
    }));
  }, { id: user, key: token(user) });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== 'fixture.invalid' || !url.pathname.startsWith('/rest/v1/')) return route.abort();
    const headers = request.headers();
    delete headers.origin;
    delete headers.apikey;
    const response = await fetch(rest + url.pathname.slice('/rest/v1'.length) + url.search, {
      method: request.method(), headers, body: request.postData() ?? undefined,
    });
    return route.fulfill({
      status: response.status,
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
  return context;
}

(async () => {
  const anonymous = await fetch(rest + '/editorial_articles');
  assert.equal(anonymous.status, 401);
  const denied = { authorization: 'Bearer ' + token(scheduler), 'content-type': 'application/json' };
  const permitted = { authorization: 'Bearer ' + token(admin), 'content-type': 'application/json' };
  let response = await fetch(rest + '/editorial_articles', { headers: denied });
  assert.deepEqual(await response.json(), []);
  response = await fetch(rest + '/editorial_release_requests', {
    method: 'POST', headers: denied,
    body: JSON.stringify({ article_id: 'a0001', operation: 'unpublish', base_release: 'repository-v3', expected_revision: 1 }),
  });
  assert.equal(response.status, 403);
  response = await fetch(rest + '/editorial_authors', { method: 'POST', headers: denied, body: '{"author_id":"denied","document":{}}' });
  assert.equal(response.status, 403);
  response = await fetch(rest + '/editorial_articles?article_id=eq.a0001', {
    method: 'PATCH', headers: permitted, body: '{"number":999}',
  });
  assert.equal(response.status, 403);
  console.log('PASS PostgREST authorization and immutable article ID');

  const browser = await chromium.launch({ executablePath: process.env.CMS_CHROMIUM_PATH || '/usr/bin/chromium' });
  try {
    const limited = await contextFor(browser, scheduler);
    const limitedPage = await limited.newPage();
    await limitedPage.goto(base + '/rf-admin/articles');
    await limitedPage.getByText('Your account does not have access to this editorial area.').waitFor();
    assert.equal(await limitedPage.getByRole('button', { name: 'New article' }).count(), 0);
    await limited.close();

    const context = await contextFor(browser, admin);
    const page = await context.newPage();
    await page.goto(base + '/rf-admin/authors');
    await page.getByRole('button', { name: 'RED FITNESS', exact: true }).waitFor();
    await page.getByLabel('Profile slug').fill('editorial-qa');
    await page.getByLabel('Display name').fill('Editorial QA fixture');
    await page.getByLabel('Identity type').click();
    await page.getByRole('option', { name: 'Organization' }).click();
    await page.getByLabel('Editorial role').fill('Local test only');
    await page.getByLabel('Biography').fill('An unpublished profile used to verify the isolated editorial workflow.');
    await page.getByRole('button', { name: 'Save author' }).click();
    await page.getByText(/Author saved/).waitFor();

    await page.goto(base + '/rf-admin/articles');
    await page.getByRole('table', { name: 'Editorial articles' }).waitFor();
    await page.getByLabel('Search articles').fill('a0001');
    assert.equal(await page.getByRole('row').count(), 2);
    await page.getByLabel('Search articles').clear();
    await page.getByRole('link', { name: 'Edit a0001' }).click();
    await page.getByRole('textbox', { name: 'Article body' }).waitFor();
    assert.equal(await page.getByLabel('URL keyword').isDisabled(), true);
    const title = page.getByLabel('Article title', { exact: true });
    const editorUrl = page.url();
    const discardDialogs = [];
    let discard = false;
    const onDiscard = async dialog => {
      discardDialogs.push(dialog.message());
      if (discard) await dialog.accept();
      else await dialog.dismiss();
    };
    page.on('dialog', onDiscard);
    await title.fill('Unsaved Back test');
    await Promise.all([page.waitForEvent('dialog'), page.goBack()]);
    await page.waitForURL(editorUrl);
    assert.equal(page.url(), editorUrl);
    assert.equal(await title.inputValue(), 'Unsaved Back test');
    discard = true;
    await Promise.all([page.waitForEvent('dialog'), page.goBack()]);
    await page.getByRole('table', { name: 'Editorial articles' }).waitFor();
    await page.goForward();
    await page.getByRole('textbox', { name: 'Article body' }).waitFor();
    assert.notEqual(await title.inputValue(), 'Unsaved Back test');
    await page.getByRole('link', { name: 'Articles', exact: true }).click();
    await page.goBack();
    await page.getByRole('textbox', { name: 'Article body' }).waitFor();
    discard = false;
    await title.fill('Unsaved Forward test');
    await Promise.all([page.waitForEvent('dialog'), page.goForward()]);
    await page.waitForURL(editorUrl);
    assert.equal(page.url(), editorUrl);
    assert.equal(await title.inputValue(), 'Unsaved Forward test');
    discard = true;
    await Promise.all([page.waitForEvent('dialog'), page.goForward()]);
    await page.getByRole('table', { name: 'Editorial articles' }).waitFor();
    page.off('dialog', onDiscard);
    assert.deepEqual(discardDialogs, Array(4).fill('Discard unsaved editorial changes?'));
    await page.getByRole('link', { name: 'Duplicate a0001' }).click();
    assert.match(await page.getByLabel('Article title', { exact: true }).inputValue(), /^Copy of /);
    assert.equal(await page.getByLabel('URL keyword').isDisabled(), false);
    page.once('dialog', dialog => dialog.accept());
    await page.getByRole('link', { name: 'Articles', exact: true }).click();
    await page.getByRole('link', { name: 'New article' }).click();
    await page.getByLabel('Article title', { exact: true }).fill('Unpublished editorial pilot');
    const slug = page.getByLabel('URL keyword');
    assert.equal(await slug.inputValue(), '');
    assert.equal(await slug.getAttribute('placeholder'), 'unpublished-editorial-pilot');
    await slug.fill('Invalid SEO slug');
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Use only lowercase letters, numbers, and single hyphens in the URL keyword.').waitFor();
    await slug.clear();
    await page.getByLabel('Rubric').click();
    await page.getByRole('option', { name: 'Personal Training', exact: true }).click();
    await page.getByLabel('Author', { exact: true }).click();
    await page.getByRole('option', { name: 'Editorial QA fixture' }).click();
    await page.getByRole('button', { name: 'Cover image', exact: true }).click();
    await page.getByLabel('Cover image URL or repository asset').fill('javascript:invalid');
    await page.getByText('This URL could not be previewed as a public image.').waitFor();
    await page.getByLabel('Cover image URL or repository asset').fill('/assets/background/member.webp');
    await page.getByLabel('Cover alt text').fill('Trainer next to the benches');
    await page.getByLabel('Cover caption (optional)').fill('Planning a first training session');
    await page.getByRole('button', { name: 'SEO settings', exact: true }).click();
    await page.getByLabel('SEO title (optional)').fill('Editorial pilot SEO title');
    await page.getByLabel('Excerpt / meta description').fill('An isolated pilot for the article publishing integration.');
    await page.getByLabel('Primary keyword').fill('unpublished editorial pilot');
    await page.getByLabel('Secondary keywords (comma-separated)').fill('editorial QA');
    await page.getByLabel('Topic cluster').fill('coaching');
    await page.getByLabel('Search intent').click();
    await page.getByRole('option', { name: 'plan', exact: true }).click();
    await page.getByRole('button', { name: 'Commercial CTA', exact: true }).click();
    await page.getByLabel('Commercial CTA', { exact: true }).click();
    await page.getByRole('option', { name: 'Lihat Personal Training' }).click();
    await page.getByLabel('Direct answer').fill('This fixture is only for a local publication test.');
    const body = page.getByRole('textbox', { name: 'Article body' });
    await body.fill('Pilot checklist');
    await page.getByRole('button', { name: 'H2', exact: true }).click();
    await body.press('End');
    await body.press('Enter');
    await body.press('Control+b');
    await page.keyboard.insertText('Verify draft isolation');
    await body.press('Control+b');
    await page.keyboard.insertText(' using ');
    await page.getByRole('button', { name: 'Insert or edit link' }).click();
    await page.getByLabel('Link URL').fill('/articles/a0003');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await page.getByRole('button', { name: 'Insert table' }).click();
    await body.locator('table').waitFor();
    await page.getByRole('button', { name: 'Add row', exact: true }).click();
    assert.equal(await body.locator('tr').count(), 4);
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    assert.ok(await body.locator('tr').count() < 4);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    assert.equal(await body.locator('tr').count(), 4);
    await page.getByRole('button', { name: 'Preview draft' }).click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Pilot checklist' }).waitFor();
    await page.getByRole('button', { name: 'Close preview' }).click();
    const saveDialogs = [];
    const onSaveDialog = async dialog => {
      saveDialogs.push(dialog.message());
      await dialog.dismiss();
    };
    page.on('dialog', onSaveDialog);
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    await page.getByText('Edit a0009', { exact: true }).waitFor();
    assert.equal(await slug.inputValue(), 'unpublished-editorial-pilot');
    await page.goBack();
    await page.getByRole('table', { name: 'Editorial articles' }).waitFor();
    await page.goForward();
    await page.reload();
    await page.getByRole('textbox', { name: 'Article body' }).locator('table').waitFor();
    page.off('dialog', onSaveDialog);
    assert.deepEqual(saveDialogs, []);
    await page.getByRole('button', { name: 'SEO settings', exact: true }).click();
    assert.equal(await page.getByLabel('SEO title (optional)').inputValue(), 'Editorial pilot SEO title');
    response = await fetch(rest + '/editorial_release_requests', {
      method: 'POST', headers: permitted,
      body: JSON.stringify({ article_id: 'a0009', operation: 'publish', base_release: 'repository-v3', expected_revision: 1 }),
    });
    assert.equal(response.status, 400, 'Draft cannot bypass review through the Data API');
    await page.getByLabel('Article title', { exact: true }).fill('Unpublished editorial pilot revised');
    await page.getByRole('button', { name: 'Save for review' }).click();
    await page.getByText('Saved for review.', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Prepare publish' }).click();
    await page.getByRole('button', { name: 'Prepare request' }).click();
    await page.getByText('publish request · Pending owner release').waitFor();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download frozen request' }).click();
    await (await download).saveAs(process.env.CMS_REQUEST_PATH || '/tmp/rf-editorial-test-request.json');
    await page.getByLabel('Article title', { exact: true }).fill('Later draft edits stay private');
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    response = await fetch(rest + '/editorial_release_requests?article_id=eq.a0009&select=payload', { headers: permitted });
    const [request] = await response.json();
    assert.equal(request.payload.article.title, 'Unpublished editorial pilot revised');
    assert.equal(request.payload.article.keywordSlug, 'unpublished-editorial-pilot');
    assert.equal(request.payload.article.seoTitle, 'Editorial pilot SEO title');
    assert.equal(request.payload.article.imageAlt, 'Trainer next to the benches');
    assert.equal(request.payload.article.imageCaption, 'Planning a first training session');
    assert.deepEqual(request.payload.article.internalLinkTargets, ['/articles/a0003']);
    assert.match(request.payload.article.body, /^## Pilot checklist/);
    assert.match(request.payload.article.body, /\*\*Verify draft isolation\*\*/);
    assert.match(request.payload.article.body, /\| ---/);
    assert.ok(request.payload.article.editorialUpdatedAt);
    assert.equal(request.payload.authors['editorial-qa'].name, 'Editorial QA fixture');
    assert.equal(await page.getByRole('link', { name: 'Unpublished editorial pilot revised' }).count(), 0);
    response = await fetch(rest + '/editorial_articles', { method: 'POST', headers: denied, body: JSON.stringify({ document: { title: 'Unauthorized' } }) });
    assert.equal(response.status, 403);
    if (process.env.CMS_QA_DIR) {
      await page.screenshot({ path: `${process.env.CMS_QA_DIR}/cms-v2-editor-desktop.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: 'Admin menu' }).waitFor();
      assert.ok(await page.locator('main').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
      await page.screenshot({ path: `${process.env.CMS_QA_DIR}/cms-v2-editor-mobile.png` });
      await page.goto(base + '/rf-admin/articles');
      await page.getByRole('table', { name: 'Editorial articles' }).waitFor();
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.screenshot({ path: `${process.env.CMS_QA_DIR}/cms-v2-list.png` });
    }
    console.log('PASS admin author, draft creation, private preview, edits, review, request download and frozen content');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
