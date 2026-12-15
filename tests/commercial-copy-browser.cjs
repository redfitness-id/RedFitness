const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { mkdirSync } = require('node:fs');

const origin = new URL(process.env.COPY_TEST_URL || 'http://127.0.0.1:4199').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const clubs = [{ id: 1, club_key: 'fixture', name: 'RED FITNESS Citra 8', city: 'Jakarta Barat', address: '1 Fixture Road' }];
const classes = Array.from({ length: 10 }, (_, index) => ({
  id: index + 1, title: `Kelas Contoh ${index + 1}`, category_full: 'CARDIO | 45MINS',
  category_filter: 'CARDIO', is_featured: index < 4,
}));
const schedules = [{
  id: 1, start_time: '18:30:00', day_of_week: 'Senin', trainer_name: 'Instruktur Contoh',
  classes: classes[0], clubs: clubs[0],
}];

(async () => {
  const { getPublicMetadata } = await import('../src/seo/routes.mjs');
  const { homeIntro } = await import('../src/content/commercial-copy.mjs');
  const routes = ['/', '/membership', '/personal-training', '/clubs', '/classes', '/timetable',
    '/pilates-performer', '/red-seitai', '/highligth', '/career', '/articles'];
  for (const path of routes.slice(0, 8)) {
    const response = await fetch(origin + path);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /<main><h1>[^<]+<\/h1>/, path);
    assert.ok(html.includes(`<title>${getPublicMetadata(path).title.replaceAll('&', '&amp;')}</title>`), path);
    assert.ok(html.includes(`href="${getPublicMetadata(path).canonical}"`), path);
  }
  const browser = await chromium.launch({ executablePath: process.env.COPY_CHROMIUM_PATH });
  try {
    for (const width of [1440, 768, 390]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      await context.route('**/*', route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === origin) return route.continue();
        if (url.hostname !== 'fixture.invalid') return route.abort();
        const responseHeaders = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': 'authorization, apikey, x-client-info, content-type, accept-profile',
        };
        if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: responseHeaders });
        assert.equal(request.method(), 'GET');
        const fixture = { clubs, classes, schedules }[url.pathname.split('/').at(-1)];
        return route.fulfill({ headers: responseHeaders, json: fixture ?? (request.headers().accept?.includes('object') ? null : []) });
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      for (const path of routes) {
        await page.goto(origin + path, { waitUntil: 'domcontentloaded' });
        await page.locator('footer').waitFor();
        await page.locator('main h1').waitFor();
        assert.equal(await page.locator('main h1').count(), 1, path);
        assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), getPublicMetadata(path).canonical);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.ok(overflow <= 2, `${path} at ${width}: overflow ${overflow}`);
        if (path === '/') assert.equal(await page.locator('main h1').textContent(), homeIntro.title);
        if (path === '/classes') {
          await page.getByRole('link', { name: 'Jelajahi Kelas' }).click();
          assert.equal(new URL(page.url()).hash, '#class-catalog');
          await page.getByRole('heading', { name: 'Kelas Contoh 1', exact: true }).waitFor();
          await page.getByRole('button', { name: 'Go to page 2' }).click();
          await page.getByRole('heading', { name: 'Kelas Contoh 9', exact: true }).waitFor();
          assert.equal(await page.getByText('View Detail', { exact: true }).count(), 0);
        }
        if (path === '/timetable') {
          await page.getByText('45 menit', { exact: true }).waitFor();
          await page.getByRole('button', { name: 'Selasa' }).click();
          assert.equal(await page.getByRole('button', { name: 'Selasa' }).getAttribute('aria-pressed'), 'true');
          await page.getByText('Belum ada kelas pada rentang waktu ini.', { exact: true }).first().waitFor();
        }
        if (['/classes', '/timetable', '/highligth'].includes(path)) {
          assert.equal(await page.locator('main').getByText(/corporate deal|check out now|claim free trial/i).count(), 0);
        }
        if (process.env.COPY_SCREENSHOTS) {
          mkdirSync(process.env.COPY_SCREENSHOTS, { recursive: true });
          await page.waitForTimeout(650);
          await page.screenshot({ path: `${process.env.COPY_SCREENSHOTS}/${width}-${path.slice(1) || 'home'}.png` });
        }
      }
      assert.deepEqual(errors, []);
      console.log(`PASS ${width}px: ${routes.length} routes, visible H1, responsive width, canonicals, class pagination and timetable controls`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
