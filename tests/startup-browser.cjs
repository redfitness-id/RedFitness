const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.env.STARTUP_TEST_URL || 'http://127.0.0.1:4371').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.STARTUP_CHROMIUM_PATH });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      let release;
      const chunkGate = new Promise(resolve => { release = resolve; });
      try {
        await context.route('**/*', async route => {
          const url = new URL(route.request().url());
          if (url.origin === base) {
            if (/^\/assets\/about-us-[^/]+\.js$/.test(url.pathname)) await chunkGate;
            return route.continue();
          }
          if (url.hostname === 'fixture.invalid') {
            return route.fulfill({ json: route.request().headers().accept?.includes('vnd.pgrst.object') ? null : [] });
          }
          return route.abort();
        });

        await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
        await page.locator('header').waitFor();
        const progress = page.locator('[data-route-progress]');
        await progress.waitFor({ state: 'detached' });

        const menu = page.getByRole('button', { name: 'Menu navigasi', exact: true });
        const nav = page.getByRole('navigation', { name: 'Navigasi utama' });
        if (width < 600) {
          assert.equal(await menu.getAttribute('aria-expanded'), 'false');
          const trigger = await menu.elementHandle();
          await trigger.focus();
          await page.keyboard.press('Enter');
          await nav.waitFor();
          assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
          const controlled = await trigger.getAttribute('aria-controls');
          assert.ok(controlled && await nav.evaluate((element, id) => Boolean(element.closest('[id="' + id + '"]')), controlled));
          await page.keyboard.press('Escape');
          await nav.waitFor({ state: 'hidden' });
          assert.ok(await menu.evaluate(element => document.activeElement === element));
        }

        await page.evaluate(() => window.scrollTo(0, 240));
        await page.waitForFunction(() => {
          const description = document.querySelector('main h1')?.parentElement?.parentElement;
          return description && getComputedStyle(description).opacity !== '1';
        });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.waitForFunction(() => {
          const description = document.querySelector('main h1')?.parentElement?.parentElement;
          return description && getComputedStyle(description).opacity === '1';
        });

        const membership = page.locator('main').getByRole('link', { name: 'Lihat Membership', exact: true }).first();
        await membership.click();
        await progress.first().waitFor({ state: 'visible' });
        assert.equal(await progress.first().getAttribute('aria-hidden'), 'true');
        release();
        await page.getByRole('heading', { level: 1, name: 'Gym Membership', exact: true }).waitFor();
        await progress.waitFor({ state: 'detached' });
        console.log(`PASS ${width}px: idle and pending progress, accessible Membership heading and navigation`);
      } finally {
        release();
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
