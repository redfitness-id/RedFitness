const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.env.STARTUP_TEST_URL || 'http://127.0.0.1:4381').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.STARTUP_CHROMIUM_PATH });
  try {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      let release;
      const fixtureGate = new Promise(resolve => { release = resolve; });
      let released = false;
      try {
        await context.route('**/*', async route => {
          const url = new URL(route.request().url());
          if (url.origin === base) return route.continue();
          if (url.hostname !== 'fixture.invalid') return route.abort();
          if (/\/rest\/v1\/(clubs|classes)$/.test(url.pathname) && !released) await fixtureGate;
          return route.fulfill({ json: route.request().headers().accept?.includes('vnd.pgrst.object') ? null : [] });
        });

        await page.goto(base + '/', { waitUntil: 'domcontentloaded' });
        await page.getByRole('progressbar', { name: 'Memuat kelas' }).waitFor({ state: 'attached' });
        await page.getByRole('progressbar', { name: 'Memuat lokasi klub' }).waitFor({ state: 'attached' });
        released = true;
        release();

        for (const name of ['Facebook', 'Instagram', 'YouTube']) {
          assert.ok(await page.getByRole('button', { name, exact: true }).isDisabled());
        }

        if (width < 600) {
          const menu = page.getByRole('button', { name: 'Menu navigasi', exact: true });
          const nav = page.getByRole('navigation', { name: 'Navigasi utama' });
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

        await page.locator('main').getByRole('link', { name: 'Lihat Membership', exact: true }).first().click();
        await page.getByRole('heading', { level: 1, name: 'Gym Membership', exact: true }).waitFor();

        await page.evaluate(() => {
          localStorage.setItem('i18nextLng', 'ar');
          localStorage.removeItem('settings');
        });
        await page.goto(base + '/maintenance', { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.dir === 'rtl');
        await page.getByRole('button', { name: 'settings', exact: true }).press('Enter');
        await page.getByText('Contrast', { exact: true }).waitFor();
        console.log(`PASS ${width}px: accessible labels, Membership heading, RTL and settings drawer`);
      } finally {
        release();
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
