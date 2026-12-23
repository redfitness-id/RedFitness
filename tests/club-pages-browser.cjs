const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const base = new URL(process.env.UX_TEST_URL || 'http://127.0.0.1:4317').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));

(async () => {
  const { clubPages, clubMapUrl, clubPath } = await import('../src/content/club-pages.mjs');
  const { clubContacts, servicePages, services, whatsappUrl } = await import('../src/sections/clubs/whatsapp-routing.ts');
  const browser = await chromium.launch({ executablePath: process.env.UX_CHROMIUM_PATH });
  try {
    const staticContext = await browser.newContext({ javaScriptEnabled: false });
    const staticPage = await staticContext.newPage();
    const sitemap = await (await fetch(base + '/sitemap.xml')).text();
    for (const club of clubPages) {
      const path = clubPath(club);
      const canonical = 'https://www.redfitness.co.id' + path;
      const contact = clubContacts.find(contact => contact.key === club.contactKey);
      await staticPage.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      assert.equal((await staticPage.goto(base + path)).status(), 200);
      assert.equal(await staticPage.getByRole('heading', { level: 1 }).textContent(), club.name);
      assert.equal(await staticPage.getByText(club.address, { exact: true }).count(), 1);
      assert.equal(await staticPage.locator('link[rel=canonical]').getAttribute('href'), canonical);
      assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'));
      const schema = JSON.parse(await staticPage.locator('script[type="application/ld+json"]').textContent());
      assert.equal(schema['@type'], 'HealthClub');
      assert.equal(schema.address.streetAddress, club.address);
      assert.equal(schema.image, club.image_url);
      assert.equal(await staticPage.getByRole('link', { name: 'Buka Google Maps' }).getAttribute('href'), clubMapUrl(club));
      const links = await staticPage.locator('a[href^="https://wa.me/"]').evaluateAll(anchors => anchors.map(anchor => anchor.href));
      assert.deepEqual(links, contact.services.map(service => whatsappUrl(contact, service)));
      const serviceLinks = staticPage.getByRole('heading', { name: 'Informasi layanan' }).locator('..').getByRole('link');
      assert.deepEqual(await serviceLinks.evaluateAll(anchors => anchors.map(anchor => new URL(anchor.href).pathname)),
        contact.services.map(service => servicePages[service]));
      await staticPage.unroute('**/*');
    }
    for (const [path, service] of [['/', ''], ['/clubs', ''], ['/membership', 'membership'], ['/personal-training', 'personalTraining'], ['/pilates-performer', 'pilates']]) {
      await staticPage.goto(base + path, { waitUntil: 'domcontentloaded' });
      const expected = clubPages.filter(club => !service || clubContacts.find(contact => contact.key === club.contactKey).services.includes(service));
      assert.deepEqual(await staticPage.locator('main a[href^="/clubs/"]').evaluateAll(anchors => anchors.map(anchor => new URL(anchor.href).pathname)), expected.map(clubPath));
    }
    await staticContext.close();
    console.log('PASS eight initial HTML pages, schema, Maps, WhatsApp service destinations, internal links and sitemap');

    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 940 } });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base) return route.continue();
        if (url.hostname === 'fixture.invalid') {
          return route.fulfill({
            headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' },
            json: url.pathname.endsWith('/clubs') ? clubPages : [],
          });
        }
        return route.abort();
      });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const club of clubPages) {
        const contact = clubContacts.find(item => item.key === club.contactKey);
        const service = contact.services.includes('pilates') ? 'pilates' : 'personalTraining';
        await page.goto(base + clubPath(club) + '?utm_source=google&utm_medium=cpc');
        const inquiry = page.locator('#club-inquiry');
        assert.equal(await inquiry.getByRole('link', { name: 'Tanya Membership via WhatsApp' }).getAttribute('href'),
          whatsappUrl(contact, 'membership'));
        const serviceLinks = page.getByRole('heading', { name: 'Informasi layanan' }).locator('..').getByRole('link');
        assert.deepEqual(await serviceLinks.evaluateAll(anchors => anchors.map(anchor => anchor.getAttribute('href'))),
          contact.services.map(service => servicePages[service] + '?utm_source=google&utm_medium=cpc'));
        await page.goto(base + clubPath(club) + '?service=' + service + '&utm_source=google&utm_medium=cpc');
        const action = inquiry.getByRole('link', { name: 'Tanya ' + services[service] + ' via WhatsApp' });
        assert.equal(await action.getAttribute('href'), whatsappUrl(contact, service));
        await inquiry.locator('[aria-haspopup=listbox]').click();
        assert.deepEqual(await page.getByRole('option').allTextContents(), contact.services.map(service => services[service]));
        await page.getByRole('option', { name: 'Membership', exact: true }).click();
        assert.equal(await inquiry.getByRole('link', { name: 'Tanya Membership via WhatsApp' }).getAttribute('href'),
          whatsappUrl(contact, 'membership'));
        const directory = new URL(await page.getByRole('link', { name: 'Lihat semua klub', exact: true }).getAttribute('href'), base);
        assert.deepEqual([...directory.searchParams],
          [['utm_source', 'google'], ['utm_medium', 'cpc'], ['service', 'membership'], ['club', club.contactKey]]);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), club.slug);
      }
      const branch = clubPages[0];
      const branchContact = clubContacts.find(contact => contact.key === branch.contactKey);
      await page.goto(base + clubPath(branch) + '?service=personalTraining&utm_source=google');
      await page.getByRole('link', { name: 'Lihat semua klub', exact: true }).click();
      const inquiry = page.locator('#club-inquiry');
      assert.equal(await inquiry.getByRole('link', { name: 'Tanya Personal Training via WhatsApp' }).getAttribute('href'),
        whatsappUrl(branchContact, 'personalTraining'));
      await page.locator('#club-locations').getByRole('link', { name: branch.name, exact: true }).click();
      assert.equal(await inquiry.getByRole('link', { name: 'Tanya Personal Training via WhatsApp' }).getAttribute('href'),
        whatsappUrl(branchContact, 'personalTraining'));
      assert.equal(new URL(page.url()).searchParams.get('utm_source'), 'google');
      await page.goto(base + '/clubs');
      await page.locator('#club-locations a[href^="/clubs/"]').last().waitFor();
      assert.equal(await page.locator('#club-locations a[href^="/clubs/"]').count(), 8);
      await page.goto(base + '/');
      await page.locator('main h3 a[href^="/clubs/"]').first().waitFor();
      assert.deepEqual(errors, []);
      console.log('PASS service selection, club links and layout at', width);
      await context.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
