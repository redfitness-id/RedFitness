// @ts-check
import { articlePath, articles, getArticleByPath } from '../content/articles/index.mjs';
import { editorialUpdate } from '../content/articles/dates.mjs';
import { authorPath, authors, getAuthor, RED_FITNESS_LOGO } from '../content/articles/authors.mjs';

export const SITE_ORIGIN = 'https://www.redfitness.co.id';
export const SITE_NAME = 'RED FITNESS';
export const SITE_LOGO = SITE_ORIGIN + RED_FITNESS_LOGO;
export const SOCIAL_IMAGE = `${SITE_ORIGIN}/logo/favicon.png`;

const publicPages = new Map([
  ['/', {
    title: 'RED FITNESS Indonesia | Gym, Personal Training & Classes',
    description: 'Explore RED FITNESS gym membership, personal training and group classes. Find a club and explore Pilates Performer and RED Seitai.',
  }],
  ['/membership', {
    title: 'Gym Membership in Jakarta & Nearby | RED FITNESS',
    description: 'Explore RED FITNESS gym membership in Jakarta, Bogor, Bekasi and South Tangerang. Choose a club and ask about membership options on WhatsApp.',
  }],
  ['/personal-training', {
    title: 'Personal Training in Jakarta & Nearby | RED FITNESS',
    description: 'Learn how RED FITNESS personal training works, from fitness assessments to one-on-one coaching. Ask your preferred club about sessions on WhatsApp.',
  }],
  ['/clubs', {
    title: 'Gym Locations in Jakarta & Nearby | RED FITNESS',
    description: 'Find RED FITNESS gyms in Jakarta, Bogor, Bekasi and South Tangerang. Check branch addresses and ask about membership, personal training or Pilates.',
  }],
  ['/classes', {
    title: 'Group Fitness Classes | RED FITNESS Indonesia',
    description: 'Explore RED FITNESS group fitness classes and find class schedules by club.',
  }],
  ['/timetable', {
    title: 'Group Class Timetable | RED FITNESS Indonesia',
    description: 'Choose a RED FITNESS club and day to view its scheduled group fitness classes.',
  }],
  ['/highligth', {
    title: 'Highlights | RED FITNESS Indonesia',
    description: 'Explore highlights and featured activities from RED FITNESS Indonesia.',
  }],
  ['/career', {
    title: 'Careers | RED FITNESS Indonesia',
    description: 'Explore career areas and find application information at RED FITNESS Indonesia.',
  }],
  ['/pilates-performer', {
    title: 'Reformer Pilates in Jakarta & Nearby | RED FITNESS',
    description: 'Explore Reformer Pilates with RED FITNESS. Ask the Pilates Performer team at Citra 8, Green Pramuka, Cileungsi or Graha Raya Bintaro about sessions.',
  }],
  ['/articles', {
    title: 'Panduan Gym, Pilates & Latihan | RED FITNESS',
    description: 'Baca panduan RED FITNESS untuk memilih gym dan membership, mencoba personal training atau Pilates, serta menyusun rutinitas latihan.',
  }],
  ['/red-seitai', {
    title: 'RED Seitai Therapy | RED FITNESS Indonesia',
    description: 'Explore RED Seitai, a Japanese bodywork service, and learn about its treatment options.',
  }],
]);

/** @param {string} pathname */
export function getPublicMetadata(pathname) {
  // Match React Router's case-insensitive paths and optional trailing slash.
  const path = pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const article = path.startsWith('/articles/') ? getArticleByPath(path) : undefined;
  const author = path.startsWith('/authors/') ? getAuthor(path.slice('/authors/'.length)) : undefined;
  const metadata = article ? { title: `${article.seoTitle || article.title} | RED FITNESS`, description: article.description }
    : author ? { title: `${author.name} | Profil Penulis Panduan Latihan`, description: author.biography }
      : publicPages.get(path);
  const language = article || author || path === '/articles' ? 'id' : 'en';

  return metadata ? { ...metadata, path, canonical: `${SITE_ORIGIN}${path}`, language, article, author } : undefined;
}

export function editorialPaths() {
  return ['/articles', ...articles.map(articlePath),
    ...Object.values(authors).map(author => authorPath(author.slug))];
}

export function publicPaths() {
  return [...Array.from(publicPages.keys()).filter(path => path !== '/articles'), ...editorialPaths()];
}

export function buildSitemap() {
  const paths = publicPaths();
  const urls = paths.map(path => {
    const article = getArticleByPath(path);
    const lastmod = article && editorialUpdate(article);
    return `  <url><loc>${SITE_ORIGIN}${path}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  });

  return ['<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}
