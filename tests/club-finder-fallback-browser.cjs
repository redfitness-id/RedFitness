const assert = require('node:assert/strict');
const { chromium, devices } = require('playwright');

const base = new URL(process.env.UX_TEST_URL || 'http://127.0.0.1:4317').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const reportBaseline = process.argv.includes('--baseline');
const canonicalOrigin = 'https://www.redfitness.co.id';

async function main() {
  const { clubPages, clubPath } = await import('../src/content/club-pages.mjs');
  const { eligibleClubs, services } = await import('../src/sections/clubs/whatsapp-routing.ts');
  const paths = clubPages.map(clubPath).sort();
  const browser = await chromium.launch({ executablePath: process.env.UX_CHROMIUM_PATH || '/usr/bin/chromium' });
  const liveName = clubPages[0].name + ' (fixture)';
  const liveClubs = [{ ...clubPages[0], name: liveName }, ...clubPages.slice(1)];
  const unrecognizedClub = {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Red Fitness Unlisted Fixture',
    city: 'Jakarta',
    address: 'Jalan Fixture No. 9',
    image_url: 'https://fixture.invalid/unlisted.jpg',
  };
  const branchLinks = section => section.locator('a[href^="/clubs/"]');
  const mapsLinks = section => section.locator('a[href^="https://www.google.com/maps/search/"]');
  const linkPaths = links => links.evaluateAll(anchors => anchors.map(anchor => new URL(anchor.href).pathname).sort());

  try {
    for (const profile of ['mobile', 'desktop']) {
      const device = profile === 'mobile'
        ? { ...devices['Pixel 7'], userAgent: 'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' }
        : { viewport: { width: 1440, height: 940 } };
      const staticContext = await browser.newContext({ ...device, javaScriptEnabled: false });
      await staticContext.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
      const staticPage = await staticContext.newPage();
      let clubsH1;
      let staticItemList;
      for (const path of ['/articles', '/career', '/clubs', '/highligth', '/pilates-performer']) {
        const response = await staticPage.goto(base + path);
        const main = staticPage.locator('main');
        assert.equal(response.status(), 200, path);
        assert.equal(await staticPage.locator('link[rel=canonical]').getAttribute('href'), canonicalOrigin + path);
        assert.equal(await main.locator('h1').count(), 1);
        const title = (await main.locator('h1').textContent()).replace(/\s+/g, ' ').trim();
        assert.ok(title && await main.locator('h2').count() > 0, path);
        assert.ok((await main.innerText()).trim().length > title.length + 100, path);
        if (path === '/clubs') {
          clubsH1 = title;
          assert.deepEqual(await linkPaths(branchLinks(main)), paths);
          if (!reportBaseline) {
            assert.equal(await mapsLinks(main).count(), 8);
            staticItemList = JSON.parse(await staticPage.locator('script[type="application/ld+json"]').textContent());
            assert.equal(staticItemList['@type'], 'ItemList');
            assert.deepEqual(staticItemList.itemListElement.map(({ item }) => new URL(item.url).pathname).sort(), paths);
            for (const club of clubPages) assert.ok((await main.innerText()).includes(club.address));
          }
        }
        console.log(profile, 'HTML', path, response.status(), title, 'club links:', await branchLinks(main).count(), 'Maps:', await mapsLinks(main).count());
      }
      await staticContext.close();

      for (const fixture of ['normal', 'timeout', 'network', 'empty', 'malformed', 'partial']) {
        const context = await browser.newContext(device);
        let requests = 0;
        await context.route('**/*', async route => {
          const url = new URL(route.request().url());
          if (url.origin === base) return route.continue();
          if (url.hostname !== 'fixture.invalid' || !url.pathname.startsWith('/rest/v1/')) return route.abort();
          const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
          if (route.request().method() === 'OPTIONS') return route.fulfill({ headers });
          if (url.pathname !== '/rest/v1/clubs') return route.fulfill({ headers, json: [] });
          requests += 1;
          if (fixture === 'timeout') return; // Keep the request pending until the client aborts.
          if (fixture === 'network') return route.abort('failed');
          const data = {
            normal: [...liveClubs, unrecognizedClub],
            empty: [],
            malformed: [null, { ...clubPages[0], name: 42 }],
            partial: [liveClubs[0], { ...clubPages[1], address: null }],
          }[fixture];
          return route.fulfill({ headers, json: data });
        });
        const page = await context.newPage();
        const errors = [];
        const consoleErrors = [];
        page.on('pageerror', error => errors.push(error.message));
        // External images and scripts are intentionally blocked in this isolated run.
        page.on('console', message => {
          if (message.type() === 'error' && !message.text().startsWith('Failed to load resource:')) consoleErrors.push(message.text());
        });
        const clubRequest = request => {
          const url = new URL(request.url());
          const selected = url.searchParams.get('select');
          return url.pathname === '/rest/v1/clubs' && (selected === '*' || selected?.split(',').includes('address'));
        };
        const responseReceived = ['normal', 'empty', 'malformed', 'partial'].includes(fixture)
          ? page.waitForResponse(response => clubRequest(response.request()), { timeout: 20000 })
          : null;
        const requestFailed = fixture === 'network' || (fixture === 'timeout' && !reportBaseline)
          ? page.waitForEvent('requestfailed', { predicate: clubRequest, timeout: 20000 })
          : null;
        const response = await page.goto(base + '/clubs?service=personalTraining&utm_source=google&utm_medium=cpc', { waitUntil: 'domcontentloaded' });
        const finder = page.locator('#club-locations');
        if (reportBaseline && fixture === 'malformed') {
          await responseReceived;
          await page.getByRole('heading', { name: 'Unexpected Application Error!' }).waitFor();
        } else {
          await finder.getByRole('searchbox').waitFor();
          if (!reportBaseline) assert.deepEqual(await linkPaths(branchLinks(finder)), paths);
          if (requestFailed) await requestFailed;
          if (responseReceived) await responseReceived;
          await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
          if (['normal', 'partial'].includes(fixture)) {
            await finder.getByRole('link', { name: liveName, exact: true }).waitFor();
          } else if (reportBaseline) {
            if (fixture === 'timeout') await finder.getByRole('progressbar').waitFor();
            else await finder.getByText(/Lokasi klub belum bisa ditampilkan/i).waitFor();
          }
        }
        assert.ok(requests > 0, 'The fixture must exercise a real Supabase client request');
        assert.equal(response.status(), 200);
        const h1 = await page.locator('h1').allTextContents();
        const canonical = await page.locator('link[rel=canonical]').evaluateAll(links => links.map(link => link.href));
        console.log(profile, fixture, JSON.stringify({
          status: response.status(), h1, canonical, branches: await linkPaths(branchLinks(finder)),
          maps: await mapsLinks(finder).count(), loading: await finder.getByRole('progressbar').count(),
          state: await finder.getByRole('status').allTextContents(), errors, consoleErrors,
        }));
        if (!reportBaseline) {
          assert.deepEqual(h1.map(title => title.replace(/\s+/g, ' ').trim()), [clubsH1]);
          assert.deepEqual(canonical, [canonicalOrigin + '/clubs']);
          assert.deepEqual(await linkPaths(branchLinks(finder)), paths);
          assert.equal(await mapsLinks(finder).count(), 8);
          assert.equal(await finder.getByRole('progressbar').count(), 0);
          assert.equal(await finder.getByRole('status').count(), 0);
          assert.deepEqual(errors, []);
          assert.deepEqual(consoleErrors, []);
          const schemas = await page.locator('script[type="application/ld+json"]').allTextContents();
          const lists = schemas.map(JSON.parse).filter(schema => schema['@type'] === 'ItemList');
          assert.equal(lists.length, 1);
          assert.deepEqual(lists[0], staticItemList);
          if (fixture === 'normal') {
            assert.equal(await finder.getByText(unrecognizedClub.name, { exact: true }).count(), 0);
            for (const club of clubPages) {
              const name = club.id === clubPages[0].id ? liveName : club.name;
              const expectedServices = Object.entries(services)
                .filter(([service]) => eligibleClubs(service).some(contact => contact.key === club.contactKey))
                .map(([, label]) => label);
              const details = finder.getByRole('heading', { name, exact: true }).locator('..');
              assert.equal(await details.getByText(/^Layanan yang bisa ditanyakan:/).textContent(),
                'Layanan yang bisa ditanyakan: ' + expectedServices.join(' · '), name);
            }
          }
          const search = finder.getByRole('searchbox');
          await search.fill(clubPages[0].address.slice(0, 20));
          assert.deepEqual(await linkPaths(branchLinks(finder)), [clubPath(clubPages[0])]);
          const detail = new URL(await branchLinks(finder).getAttribute('href'), base);
          assert.equal(detail.searchParams.get('utm_source'), 'google');
          assert.equal(detail.searchParams.get('utm_medium'), 'cpc');
          assert.equal(detail.searchParams.get('service'), 'personalTraining');
          assert.equal(detail.hash, '#club-inquiry');
          await search.fill('no matching branch fixture');
          assert.match(await finder.getByRole('status').textContent(), /Belum ada klub yang cocok/);
          await search.clear();
          assert.deepEqual(await linkPaths(branchLinks(finder)), paths);
        }
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
