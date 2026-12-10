// @ts-check
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { articlePath, articles, rubrics } from '../src/content/articles/index.mjs';
import { authorPath, authors } from '../src/content/articles/authors.mjs';
import { articleLinks, articlesByAuthor } from '../src/content/articles/graph.mjs';
import { formatEditorialDate } from '../src/content/articles/dates.mjs';
import { editorialSchema } from '../src/seo/editorial-schema.mjs';
import { getPublicMetadata } from '../src/seo/routes.mjs';

const fallbackStyle = `
  .editorial-static { background:#080808; color:#fff; margin:-8px; min-height:100vh; font:16px/1.65 Poppins,Arial,sans-serif; }
  .editorial-static main, .editorial-static nav { box-sizing:border-box; width:min(100%, 890px); margin:auto; padding:1.25rem; }
  .editorial-static nav { border-bottom:1px solid #444; }
  .editorial-static h1 { font-size:clamp(2rem,5vw,3.6rem); line-height:1.12; }
  .editorial-static a { color:#ff8486; } .editorial-static img { max-width:100%; height:auto; }
  .editorial-static .editorial-cover { width:100%; aspect-ratio:16/7; object-fit:cover; }
  .editorial-static li { margin-bottom:.45rem; } .editorial-static .editorial-answer { padding:1rem; border-left:3px solid #df2026; background:#171111; }
`;

/** @param {string} href @param {string} label */
const anchor = (href, label) => h('a', { href }, label);

/** @param {typeof articles} items */
const articleList = items => h('ul', null,
  items.map(item => h('li', { key: item.slug }, anchor(articlePath(item.slug), item.title))));

/** @param {string | undefined} value @param {string} label */
const date = (value, label) => value && h('p', null, label, ' ', h('time', { dateTime: value }, formatEditorialDate(value)));

/** @param {NonNullable<ReturnType<typeof getPublicMetadata>>} metadata */
async function editorialBody({ author, article, description }) {
  if (article) {
    const { default: ReactMarkdown } = await import('react-markdown');
    // The library's legacy propTypes allow null even though its declared input is a string.
    const Markdown = /** @type {import('react').ComponentType<{ children: string }>} */ (/** @type {unknown} */ (ReactMarkdown));
    const links = articleLinks(article);
    const reviewer = article.reviewedByAuthorId && authors[article.reviewedByAuthorId];
    return h('article', null,
      h('p', null, rubrics[article.rubric]),
      h('h1', null, article.title),
      h('p', null, description),
      h('p', null, 'Oleh ', anchor(authorPath(links.author.slug), links.author.name), ' · ', links.author.role),
      h('p', null, links.author.biography),
      date(article.datePublished, 'Terbit'), date(article.dateModified, 'Diperbarui'),
      reviewer && h('p', null, 'Ditinjau oleh ', anchor(authorPath(reviewer.slug), reviewer.name)),
      h('img', { src: article.image, alt: '', className: 'editorial-cover' }),
      h('p', { className: 'editorial-answer' }, article.directAnswer),
      h(Markdown, { children: article.body.trim() }),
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
      articleList(articlesByAuthor(author)));
  }
  return h('section', null,
    h('h1', null, 'Panduan Latihan'),
    h('p', null, 'Baca panduan RED FITNESS untuk memilih gym, memulai latihan, dan menyiapkan kunjungan pertama.'),
    articles.map(item => h('article', { key: item.slug },
      h('p', null, rubrics[item.rubric]),
      h('h2', null, anchor(articlePath(item.slug), item.title)),
      h('p', null, item.description))));
}

/** @param {string} shell @param {string} path */
export async function renderEditorialHtml(shell, path) {
  const metadata = getPublicMetadata(path);
  if (!metadata) throw new Error(`Missing editorial metadata: ${path}`);
  const root = '<div id="root"></div>';
  const titlePattern = /<title>[^<]*<\/title>\s*<meta[^>]+name="description"[^>]*>/;
  if (!shell.includes(root) || !titlePattern.test(shell)) throw new Error('Unexpected editorial HTML shell');

  const schema = editorialSchema(metadata);
  const head = renderToStaticMarkup(h('style', null, fallbackStyle))
    + renderToStaticMarkup(h('title', null, metadata.title))
    + renderToStaticMarkup(h('meta', { name: 'description', content: metadata.description, 'data-rh': 'true' }))
    + renderToStaticMarkup(h('link', { rel: 'canonical', href: metadata.canonical, 'data-rh': 'true' }))
    + (schema ? `<script type="application/ld+json" data-rh="true">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : '');
  const content = renderToStaticMarkup(h('div', { className: 'editorial-static' },
    path !== '/articles' && h('nav', { 'aria-label': 'Panduan latihan' }, anchor('/articles', '← Semua artikel')),
    h('main', null, await editorialBody(metadata))));

  return shell.replace('<html lang="en">', '<html lang="id">')
    .replace(titlePattern, () => head)
    .replace(root, () => `<div id="root">${content}</div>`)
    .replace('<noscript>You need to enable JavaScript to run this app.</noscript>', '');
}
