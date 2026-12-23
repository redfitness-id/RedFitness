// @ts-check
import { clubPages, clubPath, getClubPage } from '../content/club-pages.mjs';
import { articlePath, articles, getArticleByPath } from '../content/articles/index.mjs';
import { editorialUpdate } from '../content/articles/dates.mjs';
import { authorPath, authors, getAuthor, RED_FITNESS_LOGO } from '../content/articles/authors.mjs';

export const SITE_ORIGIN = 'https://www.redfitness.co.id';
export const SITE_NAME = 'RED FITNESS';
export const SITE_LOGO = SITE_ORIGIN + RED_FITNESS_LOGO;
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/logo/favicon.png`;

const publicPages = new Map([
  ['/', {
    title: 'RED FITNESS Indonesia | Gym dan Tempat Fitness',
    description: 'Kenali RED FITNESS, tempat fitness untuk latihan mandiri, kelas grup, dan Personal Training. Lihat pilihan membership dan cari klub yang cocok.',
    language: 'id',
  }],
  ['/membership', {
    title: 'Membership Gym dan Info Harga | RED FITNESS',
    description: 'Ingin tahu harga membership gym? Pilih klub RED FITNESS di Jakarta, Bogor, Bekasi, atau Tangerang Selatan untuk menanyakan biaya dan ketentuan lewat WhatsApp.',
    language: 'id',
  }],
  ['/personal-training', {
    title: 'Personal Trainer di Jakarta dan Sekitarnya | RED FITNESS',
    description: 'Cari personal trainer? Pelajari asesmen awal dan sesi latihan satu lawan satu di RED FITNESS, lalu tanyakan pilihan sesi ke klub yang kamu pilih.',
    language: 'id',
  }],
  ['/clubs', {
    title: 'Cari Gym Terdekat | Lokasi Klub RED FITNESS',
    description: 'Cari gym RED FITNESS terdekat di Jakarta, Bogor, Bekasi, atau Tangerang Selatan. Cek alamat klub dan pilih layanan yang ingin kamu tanyakan lewat WhatsApp.',
    language: 'id',
  }],
  ['/classes', {
    title: 'Pilihan Kelas Fitness Grup | RED FITNESS',
    description: 'Kenali pilihan kelas fitness grup di RED FITNESS. Telusuri jenis kelas yang sesuai dengan latihanmu dan cek jadwalnya di klub pilihan.',
    language: 'id',
  }],
  ['/timetable', {
    title: 'Jadwal Kelas Gym per Klub | RED FITNESS',
    description: 'Cek jadwal kelas gym RED FITNESS berdasarkan klub dan hari. Lihat jam kelas grup yang terjadwal sebelum merencanakan kunjungan.',
    language: 'id',
  }],
  ['/highlight', {
    title: 'Highlights | RED FITNESS Indonesia',
    description: 'Explore highlights and featured activities from RED FITNESS Indonesia.',
  }],
  ['/career', {
    title: 'Careers | RED FITNESS Indonesia',
    description: 'Explore career areas and find application information at RED FITNESS Indonesia.',
  }],
  ['/pilates-performer', {
    title: 'Reformer Pilates di Jakarta dan Sekitarnya | RED FITNESS',
    description: 'Kenali sesi Reformer Pilates di RED FITNESS. Tanyakan format dan ketersediaan sesi di Citra 8, Green Pramuka, Cileungsi, atau Graha Raya Bintaro.',
    language: 'id',
  }],
  ['/articles', {
    title: 'Panduan Gym, Pilates & Latihan | RED FITNESS',
    description: 'Baca panduan RED FITNESS untuk memilih gym dan membership, mencoba personal training atau Pilates, serta menyusun rutinitas latihan.',
  }],
  ['/red-seitai', {
    title: 'RED Seitai | Layanan Perawatan Tubuh dari Jepang',
    description: 'Kenali layanan perawatan tubuh RED Seitai dan hal yang bisa ditanyakan sebelum sesi. Informasi pemesanan belum tersedia di direktori klub.',
    language: 'id',
  }],
]);

/** @param {string} pathname @param {{articles: typeof articles, authors: typeof authors}} [catalog] */
export function getPublicMetadata(pathname, catalog = { articles, authors }) {
  // Match React Router's case-insensitive paths and optional trailing slash.
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const article = path.startsWith('/articles/') ? getArticleByPath(path, catalog.articles) : undefined;
  const author = path.startsWith('/authors/') ? getAuthor(path.slice('/authors/'.length), catalog.authors) : undefined;
  const club = getClubPage(path);
  const metadata = club ? {
    title: `Gym ${club.name} | ${club.city}`,
    description: `Alamat ${club.name} di ${club.city}. Lihat petunjuk arah dan tanyakan membership atau Personal Training langsung ke klub via WhatsApp.`,
  } : article ? { title: `${article.seoTitle || article.title} | RED FITNESS`, description: article.metaDescription || article.description }
    : author ? { title: `${author.name} | Profil Penulis Panduan Latihan`, description: author.biography }
      : publicPages.get(path);
  const language = club || article || author || path === '/articles' ? 'id' : publicPages.get(path)?.language ?? 'en';

  return metadata ? { ...metadata, path, canonical: `${SITE_ORIGIN}${path}`, language, article, author, club } : undefined;
}

export function editorialPaths(catalog = { articles, authors }) {
  return ['/articles', ...catalog.articles.map(articlePath),
    ...Object.values(catalog.authors).map(author => authorPath(author.slug))];
}

export function publicPaths(catalog = { articles, authors }) {
  return [...Array.from(publicPages.keys()).filter(path => path !== '/articles'), ...clubPages.map(clubPath), ...editorialPaths(catalog)];
}

export function buildSitemap(catalog = { articles, authors }) {
  const paths = publicPaths(catalog);
  const urls = paths.map(path => {
    const article = getArticleByPath(path, catalog.articles);
    const lastmod = article && (editorialUpdate(article) ?? article.datePublished);
    return `  <url><loc>${SITE_ORIGIN}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  });

  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
