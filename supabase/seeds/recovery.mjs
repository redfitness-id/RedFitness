// Emit SQL for review and operator execution. This script never connects to a database.
import { build } from 'esbuild';
import { clubPages } from '../../src/content/club-pages.mjs';
import { starterCatalog } from '../../scripts/editorial-runtime.mjs';

const [seed, assetOrigin, ...extra] = process.argv.slice(2);
const allowed = ['clubs', 'cms', 'editorial-drafts', 'editorial-catalog'];
if (!allowed.includes(seed) || extra.length || (assetOrigin && seed !== 'clubs')) {
  throw new Error('Usage: node supabase/seeds/recovery.mjs clubs [asset-origin] | cms | editorial-drafts | editorial-catalog');
}
if (assetOrigin && new URL(assetOrigin).origin !== assetOrigin) {
  throw new Error('Club asset origin must be an origin without a path or trailing slash');
}
if (assetOrigin && !assetOrigin.startsWith('https://')) throw new Error('Club asset origin must use HTTPS');

async function loadTypescript(path) {
  const bundle = await build({ entryPoints: [new URL(path, import.meta.url).pathname],
    bundle: true, platform: 'node', format: 'esm', write: false });
  return import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].text).toString('base64'));
}

function value(input) {
  if (input === null) return 'null';
  if (typeof input === 'number') return String(input);
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  return "'" + text.replaceAll("'", "''") + "'";
}

function insert(table, columns, rows) {
  const values = rows.map(row => '  (' + row.map(value).join(', ') + ')').join(',\n');
  return 'insert into public.' + table + ' (' + columns.join(', ') + ') values\n' +
    values + '\non conflict do nothing;';
}

const statements = [];
if (seed === 'clubs') {
  const { clubContacts, normalizePhone } = await loadTypescript('../../src/sections/clubs/whatsapp-routing.ts');
  const contacts = new Map(clubContacts.map(contact => [contact.key, contact.phone]));
  statements.push(insert('clubs', ['id', 'name', 'club_key', 'slug', 'city', 'address', 'image_url', 'whatsapp_number'],
    clubPages.map(club => [
      club.id, club.name, club.contactKey, club.slug, club.city, club.address,
      assetOrigin ? assetOrigin + new URL(club.image_url).pathname : null,
      // The routing source marks this Marketing entry as example-labeled.
      club.contactKey === 'taman_palem' ? null : normalizePhone(contacts.get(club.contactKey)),
    ])));
} else if (seed === 'cms') {
  const { CONTENT_SCHEMAS } = await loadTypescript('../../src/content/index.ts');
  statements.push(insert('page_content', ['page_key', 'section_key', 'content'],
    CONTENT_SCHEMAS.flatMap(page => page.sections.map(section => [page.pageKey, section.key, section.defaults]))));
  // Existing banner keys, without introducing any image or CMS override.
  const bannerKeys = ['home', 'classes', 'clubs', 'membership', 'career', 'contact', 'highlights', 'pilates-performer', 'red-seitai'];
  statements.push(insert('banners', ['page_key'], bannerKeys.map(key => [key])));
} else if (seed === 'editorial-drafts') {
  statements.push(insert('editorial_authors', ['author_id', 'document'], Object.entries(starterCatalog.authors)));
  statements.push(insert('editorial_articles', ['number', 'document', 'status'],
    starterCatalog.articles.map(article => [Number(article.articleId.slice(1)), article, 'draft'])));
} else {
  // Optional, separately operator-approved public bootstrap for an empty
  // catalog after reconciliation. Existing catalog versions are never replaced.
  statements.push(insert('editorial_public_catalog', ['version', 'catalog'], [[1, starterCatalog]]));
}

process.stdout.write(['begin;', 'set local standard_conforming_strings = on;', ...statements, 'commit;', ''].join('\n'));
