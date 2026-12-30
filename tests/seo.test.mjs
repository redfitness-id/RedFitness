import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildSitemap, getPublicMetadata, SITE_ORIGIN } from '../src/seo/routes.mjs';
import { authorPath, authors } from '../src/content/articles/authors.mjs';
import { clubPages, clubPath, clubMapUrl } from '../src/content/club-pages.mjs';
import { healthClubSchema } from '../src/seo/club-schema.mjs';
import { articlePath, articles } from '../src/content/articles/index.mjs';

const publicPaths = [
  '/', '/membership', '/personal-training', '/clubs', '/classes', '/timetable',
  '/highlight', '/career', '/pilates-performer', '/red-seitai',
  ...clubPages.map(clubPath), '/articles',
  ...articles.map(articlePath),
  ...Object.values(authors).map(author => authorPath(author.slug)),
];

test('sitemap contains exactly the confirmed public canonical URLs once', () => {
  const sitemap = buildSitemap();
  assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">\n/);
  assert.match(sitemap, /<\/urlset>\n$/);
  const urls = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>[^<]+<\/lastmod>)?<\/url>/g)].map((match) => match[1]);
  assert.deepEqual(urls, publicPaths.map((path) => SITE_ORIGIN + path));
  assert.equal(new Set(urls).size, publicPaths.length);
});

test('Vercel redirects the legacy Highlights path before serving the canonical HTML', () => {
  const { redirects, rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(redirects.filter(rule => rule.source === '/highligth'), [
    { source: '/highligth', destination: '/highlight', permanent: true },
  ]);
  assert.deepEqual(rewrites.filter(rule => rule.source === '/highlight' || rule.source === '/highligth'), [
    { source: '/highlight', destination: '/highlight.html' },
  ]);
});

test('Vercel rewrites only verified clubs and leaves unknown public routes to the static 404', () => {
  const { rewrites } = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.deepEqual(rewrites.filter(rule => rule.source.startsWith('/clubs/')), [{
    source: `/clubs/:slug(${clubPages.map(club => club.slug).join('|')})`, destination: '/clubs/:slug.html',
  }]);
  assert.deepEqual(rewrites.filter(rule => rule.destination === '/app.html').map(rule => rule.source), [
    '/rf-admin/:path*',
    '/:page(dashboard|join|login|coming-soon|maintenance|403|500)',
    '/join/:step(select-club|select-plan|details|payment)',
  ]);
  assert.ok(rewrites.every(rule => !rule.source.startsWith('/(')));
});

test('robots declares the sitemap and permits discovery of noindex pages', () => {
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.deepEqual(robots.trim().split(/\n+/), [
    'User-agent: *',
    'Disallow:',
    `Sitemap: ${SITE_ORIGIN}/sitemap.xml`,
  ]);
});

test('public routes have distinct titles, descriptions, and clean canonicals', () => {
  const metadata = publicPaths.map((path) => getPublicMetadata(path));
  for (const [index, page] of metadata.entries()) {
    assert.equal(page.canonical, SITE_ORIGIN + publicPaths[index]);
    assert.ok(page.title);
    assert.ok(page.description);
  }
  assert.equal(new Set(metadata.map((page) => page.title)).size, publicPaths.length);
  assert.equal(new Set(metadata.map((page) => page.description)).size, publicPaths.length);
  assert.deepEqual(getPublicMetadata('/Clubs/'), getPublicMetadata('/clubs'));
  const campaignUrl = new URL('/membership/?utm_source=fixture&gclid=fixture#info', SITE_ORIGIN);
  assert.equal(getPublicMetadata(campaignUrl.pathname).canonical, `${SITE_ORIGIN}/membership`);
});

test('admin, legacy, errors, and unknown routes have no public metadata', () => {
  for (const path of ['/rf-admin', '/rf-admin/login', '/rf-admin/registrations',
    '/dashboard', '/join/payment', '/login', '/highligth', '/404', '/maintenance', '/clubs/unlisted', '/articles/unlisted', '/articles/pilates/unlisted', '/unknown']) {
    assert.equal(getPublicMetadata(path), undefined, path);
  }
});

test('eight public club pages use unique addresses and valid HealthClub identities', () => {
  assert.equal(clubPages.length, 8);
  assert.equal(new Set(clubPages.map(club => club.id)).size, 8);
  assert.equal(new Set(clubPages.map(club => club.address)).size, 8);
  for (const club of clubPages) {
    const schema = healthClubSchema(club);
    assert.equal(getPublicMetadata(clubPath(club)).club, club);
    assert.equal(schema['@type'], 'HealthClub');
    assert.equal(schema.parentOrganization['@id'], SITE_ORIGIN + '/#organization');
    assert.equal(schema.url, SITE_ORIGIN + clubPath(club));
    assert.equal(schema.address['@type'], 'PostalAddress');
    assert.equal(schema.address.streetAddress, club.address);
    assert.match(schema.address.postalCode, /^\d{5}$/);
    assert.equal(schema.hasMap, clubMapUrl(club));
    assert.equal(new URL(schema.hasMap).searchParams.get('query'), club.name + ', ' + club.address);
    assert.ok(new URL(schema.image).pathname.startsWith('/storage/v1/object/public/fitness-assets/clubs/'));
    assert.equal('openingHours' in schema, false);
  }
});
