const assert = require('node:assert/strict');
const { chromium } = require('playwright');
// Run against a local production preview built with VITE_SUPABASE_URL=https://fixture.invalid.
const base = new URL(process.env.SEO_PREVIEW_URL || 'http://127.0.0.1:4198').origin;
assert.ok(['localhost', '127.0.0.1'].includes(new URL(base).hostname));
const withFix01 = process.env.SEO_WITH_FIX01 === '1';
const commercial = ['/', '/membership', '/personal-training', '/clubs', '/classes', '/timetable', '/pilates-performer', '/red-seitai', '/highlight', '/career'];
const campaign = '?utm_source=fixture&gclid=fixture';
(async () => {
  const { getPublicMetadata } = await import('../src/seo/routes.mjs');
  const prerenderedSchemas = new Map();
  for (const path of commercial) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.ok(html.includes(`<title>${getPublicMetadata(path).title.replaceAll('&', '&amp;')}</title>`), path);
    const { title, description, language } = getPublicMetadata(path);
    const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
    assert.ok(html.includes(`<html lang="${language}">`), path);
    assert.ok(html.includes(`name="description" content="${escape(description)}"`), path);
    for (const [name, value] of [['title', title], ['description', description]]) {
      assert.ok(html.includes(`property="og:${name}" content="${escape(value)}"`), path);
      assert.ok(html.includes(`name="twitter:${name}" content="${escape(value)}"`), path);
    }
    assert.ok(html.includes(`href="${getPublicMetadata(path).canonical}"`), path);
    assert.match(html, /<main><h1>/, path);
    const service = { '/membership': 'membership', '/personal-training': 'personalTraining', '/pilates-performer': 'pilates' }[path];
    if (service) {
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/)[1]);
      assert.equal(schema['@type'], 'Service');
      prerenderedSchemas.set(path, schema);
      assert.equal(schema.provider['@id'], `${new URL(getPublicMetadata('/').canonical).href}#organization`);
      assert.deepEqual(schema.availableChannel.map(channel => new URL(channel.serviceUrl).pathname),
        [...html.matchAll(new RegExp(`href="(/clubs/[^"?]+)\\?service=${service}#club-inquiry"`, 'g'))].map(match => match[1]));
      if (service === 'pilates') assert.equal(schema.availableChannel.length, 4);
    }
    if (path === '/clubs') {
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json"[^>]*>([^<]+)<\/script>/)[1]);
      assert.equal(schema['@type'], 'ItemList');
      assert.equal(schema.itemListElement.length, 8);
      prerenderedSchemas.set(path, schema);
    }
    if (path === '/') {
      for (const link of ['/articles', '/highlight', '/career']) assert.ok(html.includes(`href="${link}"`), link);
    }
  }
  const highlightsQuery = '?utm_source=google&utm_medium=cpc&utm_campaign=community%20event&gclid=fixture&tag=a&tag=b';
  const legacyHighlights = await fetch(base + '/highligth' + highlightsQuery, { redirect: 'manual' });
  assert.equal(legacyHighlights.status, 308);
  assert.equal(legacyHighlights.headers.get('location'), '/highlight' + highlightsQuery);
  assert.doesNotMatch(await legacyHighlights.text(), /rel="canonical"/);
  const highlightsResponse = await fetch(base + '/highligth' + highlightsQuery);
  assert.equal(highlightsResponse.status, 200);
  const highlightsHtml = await highlightsResponse.text();
  assert.match(highlightsHtml, /<main><h1>Our Highlights\.<\/h1>/);
  assert.match(highlightsHtml, /<h2>Check Out Our Highlights\.<\/h2>/);
  assert.match(highlightsHtml, /<ul><li>[^<]+<\/li><li>[^<]+<\/li><li>[^<]+<\/li><\/ul>/);
  assert.match(highlightsHtml, /rel="canonical" href="https:\/\/www\.redfitness\.co\.id\/highlight"/);
  assert.doesNotMatch(highlightsHtml, /noindex|href="\/highligth"/);
  const login = await fetch(base + '/rf-admin/login');
  assert.equal(login.status, 200);
  assert.doesNotMatch(await login.text(), /name="robots"/);
  for (const path of ['/random-seo01-unlisted?utm_source=fixture', '/random-seo01-unlisted/child/',
    '/clubs/unlisted', '/join/unlisted', '/assets/not-found.png']) {
    const response = await fetch(base + path, { redirect: 'manual' });
    assert.equal(response.status, 404, path);
    const html = await response.text();
    assert.match(html, /<h1>Halaman tidak ditemukan<\/h1>/);
    assert.match(html, /name="robots" content="noindex"/);
    assert.doesNotMatch(html, /rel="canonical"|<script\b/);
    for (const href of ['/', '/clubs', '/articles']) assert.ok(html.includes(`href="${href}"`), path);
  }
  const head404 = await fetch(base + '/random-seo01-unlisted', { method: 'HEAD' });
  assert.equal(head404.status, 404);
  assert.equal(await head404.text(), '');
  const sitemap = await fetch(`${base}/sitemap.xml`);
  assert.equal(sitemap.status, 200);
  assert.match(sitemap.headers.get('content-type'), /xml/);
  const sitemapXml = await sitemap.text();
  assert.match(sitemapXml, /<urlset /);
  assert.equal(sitemapXml.split('<loc>https://www.redfitness.co.id/highlight</loc>').length - 1, 1);
  assert.doesNotMatch(sitemapXml, /\/highligth<\/loc>/);
  const robots = await fetch(`${base}/robots.txt`);
  assert.equal(robots.status, 200);
  assert.match(robots.headers.get('content-type'), /text\/plain/);
  assert.ok((await robots.text()).includes('Sitemap: https://www.redfitness.co.id/sitemap.xml'));

  const browser = await chromium.launch({ executablePath: process.env.SEO_CHROMIUM_PATH });
  try {
    const paths = commercial;
    for (const width of [1440,390]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, isMobile: width < 600, reducedMotion: 'reduce' });
      await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin === base && route.request().method() === 'GET') return route.continue();
        if (url.hostname === 'fixture.invalid') {
          const object = route.request().headers().accept?.includes('vnd.pgrst.object');
          return route.fulfill({ json: object ? null : [] });
        }
        return route.abort();
      });
      const page = await context.newPage();
      const open = path => page.goto(base + path, { waitUntil: 'domcontentloaded' });
      const head = async () => page.evaluate(() => ({
        canonical: document.querySelector('link[rel=canonical]')?.href,
        descriptions: Array.from(document.querySelectorAll('meta[name=description]'), tag => tag.content),
        ogUrl: document.querySelector('meta[property="og:url"]')?.content,
        ogTitle: document.querySelector('meta[property="og:title"]')?.content,
        title: document.title,
        canonicals: document.querySelectorAll('link[rel=canonical]').length,
        ogTitles: document.querySelectorAll('meta[property="og:title"]').length,
        twitterTitles: document.querySelectorAll('meta[name="twitter:title"]').length,
        imageSize: ['width', 'height'].map(
          dimension => document.querySelector(`meta[property="og:image:${dimension}"]`)?.content
        ),
        robots: document.querySelector('meta[name=robots]')?.content,
        schema: document.querySelector('script[type="application/ld+json"]')?.textContent,
        lang: document.documentElement.lang,
        viewport: document.querySelector('meta[name=viewport]').content,
      }));
      for (const path of paths) {
        const canonical = 'https://www.redfitness.co.id' + path;
        await open(path);
        await page.locator('link[rel=canonical]').waitFor({ state:'attached' });
        await page.locator('footer').waitFor({ state:'attached' });
        await page.locator('main h1').first().waitFor({ state:'attached' });
        const h = await head();
        assert.equal(h.lang, getPublicMetadata(path).language, path);
        assert.equal(h.canonical,canonical,path);
        assert.equal(h.ogUrl,canonical,path);
        assert.equal(h.ogTitle,h.title,path);
        assert.equal(h.canonicals,1,path);
        assert.equal(h.ogTitles,1,path);
        assert.equal(h.twitterTitles,1,path);
        assert.deepEqual(h.imageSize,['512','512'],path);
        assert.equal(h.descriptions.length,1,path);
        assert.equal(h.robots,undefined,path);
        assert.equal(h.viewport.includes('maximum-scale'),false,path);
        assert.equal(await page.locator('main h1').count(),1,path);
        if (path === '/') assert.equal(JSON.parse(h.schema)['@type'],'Organization');
        else if (prerenderedSchemas.has(path)) assert.deepEqual(JSON.parse(h.schema), prerenderedSchemas.get(path), path);
        else assert.equal(h.schema,undefined,path);
      }
      await open('/');
      const footerHighlights = page.locator('footer').getByRole('link', { name: 'Kegiatan', exact: true });
      await footerHighlights.waitFor();
      assert.equal(await footerHighlights.getAttribute('href'), '/highlight');
      const highlightsLink = width === 1440
        ? page.locator('header nav').getByRole('link', { name: 'Kegiatan', exact: true })
        : footerHighlights;
      assert.equal(await highlightsLink.getAttribute('href'), '/highlight');
      await highlightsLink.click();
      await page.waitForURL(base + '/highlight');
      const highlightsHeading = page.getByRole('heading', { level: 1, name: 'Our Highlights.', exact: true });
      await highlightsHeading.waitFor();
      await page.evaluate(legacy => {
        window.history.pushState(null, '', legacy);
        window.dispatchEvent(new PopStateEvent('popstate'));
      }, '/highligth' + highlightsQuery + '#activities');
      await page.waitForURL(base + '/highlight' + highlightsQuery + '#activities');
      await highlightsHeading.waitFor();
      assert.equal((await head()).canonical, 'https://www.redfitness.co.id/highlight');
      assert.equal(await page.locator('a[href^="/highligth"]').count(), 0);

      await open('/clubs/?utm_source=fixture&gclid=fixture#visit');
      await page.locator('link[rel=canonical]').waitFor({ state:'attached' });
      assert.equal((await head()).canonical,'https://www.redfitness.co.id/clubs');
      assert.ok(page.url().includes('utm_source=fixture'));
      const nonpublic = ['/rf-admin/login', '/rf-admin/registrations', '/random-seo01-unlisted'];
      if (!withFix01) nonpublic.push('/login', '/join/payment', '/dashboard');
      for (const path of nonpublic) {
        const response = await open(path);
        await page.locator('meta[name=robots]').waitFor({state:'attached'});
        const missing = path === '/random-seo01-unlisted';
        assert.equal(response.status(), missing ? 404 : 200, path);
        const h = await head();
        assert.equal(h.robots,'noindex',path);
        assert.equal(h.canonical,undefined,path);
        assert.equal(h.ogUrl,undefined,path);
        if (missing) {
          await page.getByRole('heading',{name:'Halaman tidak ditemukan'}).waitFor({state:'attached'});
          assert.equal(new URL(page.url()).pathname,path);
          await page.getByRole('link',{name:'Beranda'}).click();
          await page.waitForURL(base + '/');
          await page.locator('link[rel=canonical]').waitFor({state:'attached'});
          assert.equal((await head()).robots,undefined);
        }
      }
      if (withFix01) {
        const redirects = {
          '/dashboard': '/membership',
          '/join': '/membership',
          '/join/select-club': '/membership',
          '/join/select-plan': '/membership',
          '/join/details': '/membership',
          '/join/payment': '/membership',
          '/login': '/',
        };
        for (const [source, target] of Object.entries(redirects)) {
          const response = await open(`${source}${campaign}&email=fixture%40example.invalid&token=fixture&next=%2Fjoin&nonce=fixture`);
          assert.equal(response.status(),200,source);
          await page.waitForURL(base + target + campaign);
          await page.waitForFunction(canonical => document.querySelector('link[rel=canonical]')?.href === canonical,
            `https://www.redfitness.co.id${target}`);
          const h = await head();
          assert.equal(h.robots,undefined,source);
          assert.equal(h.canonicals,1,source);
          assert.equal(h.descriptions.length,1,source);
          assert.equal(h.ogTitles,1,source);
          assert.equal(h.twitterTitles,1,source);
        }
        await open(`/${campaign}&token=fixture`);
        await page.getByRole('link',{name:'Lihat Membership',exact:true}).first().click();
        await page.waitForURL(`${base}/membership${campaign}`);
        await page.waitForFunction(() => document.title.startsWith('Membership Gym'));
        const headerClub = page.locator('header').getByRole('link',{name:'Club Finder'});
        assert.equal(await headerClub.getAttribute('href'), `/clubs${campaign}`);
        // External icons are blocked by the fixture. Exercise the visible footer
        // link for the same destination and check the header target separately.
        await page.locator('footer').getByRole('link',{name:'Cari Klub',exact:true}).click();
        await page.waitForURL(`${base}/clubs${campaign}`);
        await page.waitForFunction(() => document.title.startsWith('Cari Gym Terdekat'));
      }

      // Simulate a browser-history transition so the same mounted head manager
      // must clear the previous page's metadata, including the document title.
      await open('/membership');
      await page.waitForFunction(() => document.title.startsWith('Membership Gym'));
      await page.evaluate(() => {
        const args = [null, '', '/rf-admin/login'];
        window.history.pushState(...args);
        window.dispatchEvent(new PopStateEvent('popstate'));
      });
      await page.locator('meta[name=robots]').waitFor({state:'attached'});
      const admin = await head();
      assert.equal(admin.title,'RED FITNESS Indonesia');
      assert.equal(admin.canonicals,0);
      assert.equal(admin.descriptions.length,0);
      assert.equal(admin.ogTitles,0);
      assert.equal(admin.twitterTitles,0);
      await page.goBack({waitUntil:'domcontentloaded'});
      await page.waitForFunction(() => document.title.startsWith('Membership Gym'));
      assert.equal((await head()).robots,undefined);
      console.log(`PASS ${width}px: 10 public pages, metadata/canonicals, H1s, nonpublic noindex, unknown routes, SPA metadata reset and restore${withFix01 ? ' and FIX-01 redirects/CTA allowlisting' : ''}`);
      await context.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
