// @ts-check
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { articlePath, articleMarkdown, articles, rubrics } from '../src/content/articles/index.mjs';
import { articleCardImage, newestArticles } from '../src/content/articles/hub.mjs';
import { authorPath, authors } from '../src/content/articles/authors.mjs';
import { articleLinks, articlesByAuthor } from '../src/content/articles/graph.mjs';
import { articleBreadcrumbs } from '../src/content/articles/breadcrumbs.mjs';
import { editorialUpdate, formatEditorialDate } from '../src/content/articles/dates.mjs';
import { breadcrumbSchema, editorialSchema } from '../src/seo/editorial-schema.mjs';
import { getPublicMetadata } from '../src/seo/routes.mjs';

const fallbackStyle = `
  .editorial-static { background:#080808; color:#fff; margin:-8px; min-height:100vh; font:16px/1.65 Poppins,Arial,sans-serif; }
  .editorial-static main, .editorial-static nav { box-sizing:border-box; width:min(100%, 890px); margin:auto; padding:1.25rem; }
  .editorial-static nav { border-bottom:1px solid #444; }
  .editorial-static h1 { font-size:clamp(2rem,5vw,3.6rem); line-height:1.12; }
  .editorial-static a { color:#ff8486; } .editorial-static img { max-width:100%; height:auto; }
  .editorial-static .editorial-cover { width:100%; aspect-ratio:16/7; object-fit:cover; }
  .editorial-static .editorial-card-cover { display:block; width:100%; aspect-ratio:2/1; object-fit:cover; }
  .editorial-static .editorial-card { border:1px solid #292929; background:#111; }
  .editorial-static .editorial-card-details { padding:1rem; }
  .editorial-static .editorial-grid { display:grid; gap:1.5rem; }
  @media (min-width:600px) { .editorial-static .editorial-grid { grid-template-columns:repeat(2,minmax(0,1fr)); } }
  @media (min-width:1200px) { .editorial-static .editorial-grid { grid-template-columns:repeat(3,minmax(0,1fr)); } }
  .editorial-static .editorial-crumbs { padding:0; border:0; }
  .editorial-static .editorial-crumbs ol { display:flex; flex-wrap:wrap; gap:.5rem; padding:0; list-style:none; }
  .editorial-static .editorial-crumbs li + li::before { content:'›'; margin-right:.5rem; }
  .editorial-static li { margin-bottom:.45rem; } .editorial-static .editorial-answer { padding:1rem; border-left:3px solid #df2026; background:#171111; }
`;

/** @param {string} href @param {string} label */
const anchor = (href, label) => h('a', { href }, label);

/** @param {typeof articles} items */
const articleList = items => h('ul', null,
  items.map(item => h('li', { key: item.articleId }, anchor(articlePath(item), item.title))));

/** @param {string | undefined} value @param {string} label */
const date = (value, label) => value && h('p', null, label, ' ', h('time', { dateTime: value }, formatEditorialDate(value)));

/** @param {NonNullable<ReturnType<typeof getPublicMetadata>>} metadata @param {{articles: typeof articles, authors: typeof authors}} catalog */
async function editorialBody({ author, article }, catalog) {
  if (article) {
    const [{ default: ReactMarkdown }, { default: remarkGfm }] = await Promise.all([import('react-markdown'), import('remark-gfm')]);
    // The library's legacy propTypes allow null even though its declared input is a string.
    const Markdown = /** @type {import('react').ComponentType<{ children: string, remarkPlugins: unknown[] }>} */ (/** @type {unknown} */ (ReactMarkdown));
    const links = articleLinks(article, catalog);
    const reviewer = article.reviewedByAuthorId && catalog.authors[article.reviewedByAuthorId];
    return h('article', null,
      h('nav', { 'aria-label': 'Jejak navigasi', className: 'editorial-crumbs' },
        h('ol', null, articleBreadcrumbs(article).map(({ label, path }, index, crumbs) =>
          h('li', { key: path }, index === crumbs.length - 1
            ? h('span', { 'aria-current': 'page' }, label)
            : anchor(path, label))))),
      h('p', null, rubrics[article.rubric]),
      h('h1', null, article.title),
      h('p', null, article.description),
      article.directAnswer && h('p', { className: 'editorial-answer' }, article.directAnswer),
      h('p', null, 'Oleh ', anchor(authorPath(links.author.slug), links.author.name), ' · ', links.author.role),
      h('p', null, links.author.biography),
      date(article.datePublished, 'Diterbitkan:'), date(editorialUpdate(article), 'Terakhir diperbarui:'),
      reviewer && h('p', null, 'Ditinjau oleh ', anchor(authorPath(reviewer.slug), reviewer.name)),
      article.image && h('img', { src: article.image, alt: article.imageAlt ?? '', className: 'editorial-cover' }),
      article.image && article.imageCaption && h('p', null, article.imageCaption),
      h(Markdown, { children: articleMarkdown(article, catalog.articles), remarkPlugins: [remarkGfm] }),
      h('p', null, anchor(links.pillar.href, links.pillar.label)),
      links.related.length > 0 && h('section', null, h('h2', null, 'Artikel terkait'), articleList(links.related)));
  }
  if (author) {
    return h('section', null,
      author.image && h('img', { src: author.image, alt: '', width: 170 }),
      h('h1', null, author.name),
      h('p', null, author.role),
      h('p', null, author.biography),
      h('h2', null, `Artikel oleh ${author.name}`),
      articleList(articlesByAuthor(author, catalog.articles)));
  }
  return h('section', null,
    h('h1', null, 'Panduan Latihan'),
    h('p', null, 'Baca panduan RED FITNESS untuk memilih gym, memulai latihan, dan menyiapkan kunjungan pertama.'),
    h('div', { className: 'editorial-grid' }, newestArticles(catalog.articles).map(item =>
      h('article', { key: item.articleId, className: 'editorial-card' },
        h('img', { src: articleCardImage(item.image), alt: '', loading: 'lazy', className: 'editorial-card-cover' }),
        h('div', { className: 'editorial-card-details' },
          h('p', null, rubrics[item.rubric]),
          h('h2', null, anchor(articlePath(item), item.title)),
          h('p', null, item.description))))));
}

/** @param {string} shell @param {string} path @param {{articles: typeof articles, authors: typeof authors}} [catalog] */
export async function renderEditorialHtml(shell, path, catalog = { articles, authors }) {
  const metadata = getPublicMetadata(path, catalog);
  if (!metadata) throw new Error(`Missing editorial metadata: ${path}`);
  const root = '<div id="root"></div>';
  const titlePattern = /<title>[^<]*<\/title>\s*<meta[^>]+name="description"[^>]*>/;
  if (!shell.includes(root) || !titlePattern.test(shell)) throw new Error('Unexpected editorial HTML shell');

  const schema = editorialSchema(metadata, catalog.authors, catalog.articles);
  const schemas = metadata.article ? [schema, breadcrumbSchema(metadata.article)] : [schema];
  const head = renderToStaticMarkup(h('style', null, fallbackStyle))
    + renderToStaticMarkup(h('title', null, metadata.title))
    + renderToStaticMarkup(h('meta', { name: 'description', content: metadata.description, 'data-rh': 'true' }))
    + renderToStaticMarkup(h('link', { rel: 'canonical', href: metadata.canonical, 'data-rh': 'true' }))
    + renderToStaticMarkup(h('meta', { property: 'og:url', content: metadata.canonical, 'data-rh': 'true' }))
    + schemas.filter(Boolean).map(item =>
      `<script type="application/ld+json" data-rh="true">${JSON.stringify(item).replace(/</g, '\\u003c')}</script>`).join('');
  const content = renderToStaticMarkup(h('div', { className: 'editorial-static' },
    metadata.author && h('nav', { 'aria-label': 'Panduan latihan' }, anchor('/articles', '← Semua artikel')),
    h('main', null, await editorialBody(metadata, catalog))));

  return shell.replace('<html lang="en">', '<html lang="id">')
    .replace(titlePattern, () => head)
    .replace(root, () => `<div id="root">${content}</div>`)
    .replace('<noscript>You need to enable JavaScript to run this app.</noscript>', '');
}
