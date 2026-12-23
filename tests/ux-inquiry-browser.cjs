const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = new URL(process.env.UX_TEST_URL || 'http://127.0.0.1:4220').origin;
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(origin).hostname));
const campaign = '?utm_source=fixture&utm_medium=cpc&gclid=fixture&fbclid=social';
const incoming = campaign + '&email=fixture%40example.invalid&token=fixture&next=%2Fjoin';
(async () => {
  const { clubPages } = await import('../src/content/club-pages.mjs');
  const central = clubPages.find(club => club.slug === 'bogor');
  const south = clubPages.find(club => club.slug === 'tambun');
  const clubs = [
    { ...central, name: 'Fixture Central', city: 'North', address: '1 Test Road' },
    { ...south, name: 'Fixture South', city: 'South', address: '2 Sample Street' },
    { id: '11111111-1111-4111-8111-111111111111', name: 'Fixture Unlisted', city: 'North', address: '' },
  ];
  const browser = await chromium.launch({ executablePath: process.env.UX_CHROMIUM_PATH });
  try {
    for (const width of [1440, 390, 320]) {
      const context = await browser.newContext({
        viewport: { width, height: 740 }, isMobile: width < 600, reducedMotion: 'reduce',
      });
      let submissions = 0;
      const blockedAnalytics = [];
      await context.route('**/*', (route) => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin === origin && request.method() === 'GET') return route.continue();
        if (url.hostname === 'fixture.invalid') {
          const headers = {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type, accept-profile',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          };
          if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
          if (url.pathname.includes('/functions/v1/send-registration-email')) {
            submissions += 1;
            return route.fulfill({ headers, json: width === 320 ? {} : { success: true } });
          }
          if (url.pathname.endsWith('/clubs')) return route.fulfill({ headers, json: clubs });
          if (url.searchParams.get('page_key') === 'eq.membership' && url.searchParams.get('section_key') === 'eq.hero') {
            return route.fulfill({ headers, json: { content: {
              title_line1: 'GET YOUR', title_line2: 'STAR POWER', title_line3: 'ON.',
            } } });
          }
          const object = request.headers().accept?.includes('vnd.pgrst.object');
          return route.fulfill({ headers, json: object ? null : [] });
        }
        if (/googletagmanager|google-analytics/.test(url.hostname)) blockedAnalytics.push(url.origin);
        return route.abort();
      });
      const page = await context.newPage();
      const open = (path) => page.goto(origin + path + incoming, { waitUntil: 'domcontentloaded' });
      const link = (name) => page.locator('main').getByRole('link', { name, exact: true }).first();
      const visitSection = async (label, id) => {
        await link(label).click();
        assert.equal(new URL(page.url()).hash, '#' + id);
        assert.equal(await page.locator(`[id="${id}"]`).count(), 1);
        assert.equal(new URL(page.url()).search, incoming);
      };

      const inquiry = async (label, service, selected, expectedClubCount) => {
        const destination = '/clubs' + campaign + '&service=' + service + '#club-inquiry';
        const serviceLink = page.locator('main').getByRole('link', { name: label, exact: true })
          .and(page.locator(`a[href="${destination}"]`));
        assert.equal(await serviceLink.getAttribute('href'), destination);
        await serviceLink.click();
        await page.waitForURL(origin + destination);
        const form = page.locator('#club-inquiry');
        await form.getByText(selected, { exact: true }).waitFor();
        await page.waitForFunction(() => {
          const top = document.querySelector('#club-inquiry')?.getBoundingClientRect().top;
          return top >= 0 && top < window.innerHeight;
        });
        await form.locator('[aria-haspopup=listbox]').nth(1).click();
        assert.equal(await page.getByRole('option').count(), expectedClubCount);
        await page.getByRole('option', { name: 'Citra 8 JKT' }).click();
        const url = new URL(await form.getByRole('link', { name: 'Tanya ' + selected + ' via WhatsApp' }).getAttribute('href'));
        assert.equal(url.origin, 'https://wa.me');
        assert.equal(url.pathname, '/6281717717706');
        assert.ok(url.searchParams.get('text').includes(selected));
      };

      await Promise.all([
        page.waitForResponse(response => response.url().includes('page_key=eq.membership') && response.url().includes('section_key=eq.hero')),
        open('/membership'),
      ]);
      await page.getByRole('heading', { name: /gym\s*membership/i }).waitFor();
      assert.equal(await page.locator('main').getByRole('button', { name: /try now|check out now/i }).count(), 0);
      await inquiry('Pilih Klub untuk Membership', 'membership', 'Membership', 8);
      await open('/membership');
      await link('Kenali Personal Training').click();
      await page.waitForURL(origin + '/personal-training' + campaign);
      await open('/personal-training');
      assert.equal(await page.locator('main input[type=email]').count(), 0);
      await inquiry('Pilih Klub untuk Personal Training', 'personalTraining', 'Personal Training', 8);

      await open('/pilates-performer');
      await visitSection('Lihat Pilihan Sesi', 'pilates-programs');
      assert.equal(await page.getByRole('button', { name: 'Start Your Program', exact: true }).count(), 0);
      await inquiry('Tanya Reformer Pilates', 'pilates', 'Pilates Performer', 4);

      await open('/red-seitai');
      await visitSection('Kenali Sesi RED Seitai', 'seitai-treatments');
      assert.equal(await page.getByRole('button', { name: 'Book a Session', exact: true }).count(), 0);
      await link('Lihat Direktori Klub').click();
      await page.waitForURL(origin + '/clubs' + campaign);
      await page.getByText('Fixture Central', { exact: true }).waitFor();
      await page.locator('#club-locations').getByRole('heading', { name: 'Red Fitness Cileungsi' })
        .locator('../..').getByText('Layanan yang bisa ditanyakan: Membership · Personal Training · Pilates Performer').waitFor();
      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
      assert.equal(schema['@type'], 'ItemList');
      assert.equal(schema.itemListElement.length, 8);
      assert.deepEqual(schema.itemListElement.find(({ item }) => item.url.endsWith('/citra-8')).item, {
        '@id': 'https://www.redfitness.co.id/clubs/citra-8#club',
        url: 'https://www.redfitness.co.id/clubs/citra-8',
      });
      assert.equal(await page.locator('main').getByRole('button', { name: /virtual tour|claim free trial|get proposal/i }).count(), 0);
      const map = page.getByRole('link', { name: /alamat Fixture Central di Google Maps/ });
      const mapUrl = new URL(await map.getAttribute('href'));
      assert.equal(mapUrl.origin, 'https://www.google.com');
      assert.equal(mapUrl.pathname, '/maps/search/');
      assert.deepEqual([...mapUrl.searchParams], [['api', '1'], ['query', 'Fixture Central, 1 Test Road']]);
      assert.equal(await map.getAttribute('rel'), 'noopener noreferrer');
      assert.equal(await page.getByRole('link', { name: /alamat Fixture Unlisted di Google Maps/ }).count(), 0);
      const search = page.getByRole('searchbox', { name: 'Cari lokasi klub' });
      await search.fill('sample street');
      await page.getByText('Fixture South', { exact: true }).waitFor();
      assert.equal(await page.getByText('Fixture Central', { exact: true }).count(), 0);
      await search.fill('no matching fixture');
      await page.getByText('Belum ada klub yang cocok dengan pencarianmu.').waitFor();

      await open('/membership');
      const toggle = page.getByRole('button', { name: 'AJUKAN FREE TRIAL', exact: true });
      await toggle.focus();
      await page.keyboard.press('Enter');
      const panel = page.getByRole('region', { name: 'Free Trial' });
      await panel.waitFor();
      const bounds = await panel.evaluate((element) => ({
        left: element.getBoundingClientRect().left,
        right: element.getBoundingClientRect().right,
        bottom: element.getBoundingClientRect().bottom,
        vw: document.documentElement.clientWidth,
        vh: window.innerHeight,
      }));
      assert.ok(bounds.left >= 0 && bounds.right <= bounds.vw + 1 && bounds.bottom <= bounds.vh + 1, JSON.stringify(bounds));
      await panel.getByRole('button', { name: 'Tutup Free Trial' }).click();
      assert.equal(await toggle.evaluate((element) => element === document.activeElement), true);
      await toggle.click();
      await panel.getByLabel(/^Nama depan/).fill('Fixture');
      const email = panel.getByLabel(/^Email/);
      const register = panel.getByRole('button', { name: 'Kirim Pengajuan Free Trial', exact: true });
      await email.fill('invalid-email');
      await register.click();
      await panel.getByRole('alert').filter({ hasText: 'Masukkan alamat email yang valid.' }).waitFor();
      assert.equal(submissions, 0);
      assert.equal(await email.evaluate(element => document.activeElement === element), true);
      await email.fill('fixture@example.invalid');
      await register.click();
      if (width === 320) {
        await panel.getByRole('alert').filter({ hasText: 'Status pengajuan belum terkonfirmasi' }).waitFor();
        assert.equal(await register.isDisabled(), true);
        assert.equal(await email.inputValue(), 'fixture@example.invalid');
      } else {
        await panel.getByText("Pengajuan Free Trial diterima.", { exact: true }).waitFor();
      }
      assert.equal(submissions, 1);
      assert.deepEqual(blockedAnalytics, []);
      console.log(`PASS ${width}px: informational service paths, campaign filtering, club search, keyboard/mobile trial and one synthetic request`);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
