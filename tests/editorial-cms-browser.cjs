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
    await limitedPage.getByText('Editorial administration requires the admin role.').waitFor();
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
    await page.getByRole('button', { name: /a0001/ }).waitFor();
    await page.getByLabel('Title', { exact: true }).fill('Unpublished editorial pilot');
    await page.getByLabel('URL keyword').fill('unpublished-editorial-pilot');
    await page.getByLabel('Rubric').click();
    await page.getByRole('option', { name: 'Personal Training', exact: true }).click();
    await page.getByLabel('Author', { exact: true }).click();
    await page.getByRole('option', { name: 'Editorial QA fixture' }).click();
    await page.getByLabel('Cover image URL or repository asset').fill('/assets/background/member.webp');
    await page.getByLabel('SEO description').fill('An isolated pilot for the article publishing integration.');
    await page.getByLabel('Primary keyword').fill('unpublished editorial pilot');
    await page.getByLabel('Secondary keywords (comma-separated)').fill('editorial QA');
    await page.getByLabel('Topic cluster').fill('coaching');
    await page.getByLabel('Search intent').click();
    await page.getByRole('option', { name: 'plan', exact: true }).click();
    await page.getByLabel('Commercial CTA').click();
    await page.getByRole('option', { name: 'Lihat Personal Training' }).click();
    await page.getByLabel('Direct answer').fill('This fixture is only for a local publication test.');
    await page.getByLabel('Article body (Markdown)').fill('## Pilot checklist\n\nVerify draft isolation and [the existing guide](/articles/a0003).');
    await page.getByRole('button', { name: 'Preview draft' }).click();
    await page.getByRole('dialog').getByRole('heading', { name: 'Pilot checklist' }).waitFor();
    await page.getByRole('button', { name: 'Close preview' }).click();
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    await page.getByText('Edit a0009', { exact: true }).waitFor();
    response = await fetch(rest + '/editorial_release_requests', {
      method: 'POST', headers: permitted,
      body: JSON.stringify({ article_id: 'a0009', operation: 'publish', base_release: 'repository-v3', expected_revision: 1 }),
    });
    assert.equal(response.status, 400, 'Draft cannot bypass review through the Data API');
    await page.getByLabel('Title', { exact: true }).fill('Unpublished editorial pilot revised');
    await page.getByRole('button', { name: 'Save for review' }).click();
    await page.getByText('Saved for review.', { exact: true }).waitFor();
    await page.getByRole('button', { name: 'Prepare publish' }).click();
    await page.getByRole('button', { name: 'Prepare request' }).click();
    await page.getByText('publish request · Pending owner release').waitFor();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download frozen request' }).click();
    await (await download).saveAs(process.env.CMS_REQUEST_PATH || '/tmp/rf-editorial-test-request.json');
    await page.getByLabel('Title', { exact: true }).fill('Later draft edits stay private');
    await page.getByRole('button', { name: 'Save draft', exact: true }).click();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    response = await fetch(rest + '/editorial_release_requests?article_id=eq.a0009&select=payload', { headers: permitted });
    const [request] = await response.json();
    assert.equal(request.payload.article.title, 'Unpublished editorial pilot revised');
    assert.equal(request.payload.authors['editorial-qa'].name, 'Editorial QA fixture');
    assert.equal(await page.getByRole('link', { name: 'Unpublished editorial pilot revised' }).count(), 0);
    response = await fetch(rest + '/editorial_articles', { method: 'POST', headers: denied, body: JSON.stringify({ document: { title: 'Unauthorized' } }) });
    assert.equal(response.status, 403);
    console.log('PASS admin author, draft creation, private preview, edits, review, request download and frozen content');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
