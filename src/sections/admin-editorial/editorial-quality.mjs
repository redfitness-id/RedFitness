// @ts-check
import { flattenExtensions, sortExtensions } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { editorialExtensions } from './editor-extensions.mjs';
import { articlePath, getArticle, resolveArticleLink } from '../../content/articles/index.mjs';
import { retiredArticlePaths } from '../../content/articles/redirects.mjs';
import { editorialMetadata } from '../../content/articles/editorial-draft.mjs';
import { publicPaths, SITE_ORIGIN } from '../../seo/routes.mjs';

/** @typedef {import('../../content/articles/index.mjs').Article} Article */
/** @typedef {import('@tiptap/core').JSONContent} MarkdownNode */
/** @typedef {typeof import('../../content/articles/authors.mjs').authors} PublicAuthors */
const markdown = new MarkdownManager({
  extensions: sortExtensions(flattenExtensions(editorialExtensions)), markedOptions: { gfm: true },
});

const normalize = (/** @type {string} */ value) =>
  value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** @param {MarkdownNode} node @returns {string} */
function textContent(node) {
  return node.text ?? (node.content ?? []).map(textContent).join('');
}

/** @param {MarkdownNode} node @returns {MarkdownNode[]} */
function descendants(node) {
  return [node, ...(node.content ?? []).flatMap(descendants)];
}

/**
 * These observations use the editor's Markdown model and the loaded public catalog.
 * They neither validate claims nor make network requests to link destinations.
 * @param {Omit<Article, 'articleId'>} draft
 * @param {{articleId?: string, published?: {articles: Article[], authors: PublicAuthors}, authorIds: string[]}} context
 */
export function editorialQuality(draft, { articleId, published, authorIds }) {
  const notices = [];
  const answer = normalize(draft.directAnswer ?? '');
  if (!answer) {
    notices.push('Add a direct answer that readers can use on its own.');
  } else if ([draft.title, draft.description].some(value => normalize(value) === answer)) {
    notices.push('The direct answer repeats the title or excerpt. State the practical answer or next step.');
  }

  if (!authorIds.includes(draft.authorId)) notices.push('Choose an author from the editorial author directory.');
  if (draft.reviewedByAuthorId && (draft.reviewedByAuthorId === draft.authorId || !authorIds.includes(draft.reviewedByAuthorId))) {
    notices.push('Use a different listed reviewer who actually reviewed the article, or clear the reviewer.');
  }

  if (published) {
    const { primaryKeyword, topicCluster, searchIntent } = editorialMetadata(draft);
    for (const article of published.articles) {
      if (article.articleId === articleId) continue;
      const keyword = normalize(primaryKeyword);
      if (keyword && normalize(article.primaryKeyword) === keyword) {
        notices.push(`Primary keyword matches ${article.articleId} · ${article.title}. Compare reader questions before publishing.`);
      } else if (draft.title.trim() && normalize(article.topicCluster) === normalize(topicCluster) && article.searchIntent === searchIntent) {
        notices.push(`Check for overlapping intent with ${article.articleId} · ${article.title} in the same topic cluster.`);
      }
    }
  }

  if (!draft.body.trim()) return notices;

  const nodes = descendants(markdown.parse(draft.body));
  if (!nodes.some(node => node.type === 'heading' && node.attrs?.level === 2 && textContent(node).trim())) {
    notices.push('Use descriptive section headings (H2) where they help readers scan the answer.');
  }

  // Commercial routes are known even when the public editorial catalog is unavailable.
  const paths = new Set(publicPaths(published ?? { articles: [], authors: {} }));
  const siteHost = new URL(SITE_ORIGIN).hostname;
  const links = new Set(nodes.flatMap(node => (node.marks ?? [])
    .filter(mark => mark.type === 'link' && typeof mark.attrs?.href === 'string')
    .map(mark => /** @type {string} */ (mark.attrs?.href))));
  let hasPillarLink = false;
  let hasExternalLink = false;
  for (const href of Array.from(links)) {
    if (href.startsWith('#')) continue;
    let url;
    try {
      if (!/^\/(?!\/)|^https?:\/\//i.test(href)) throw new Error('Unsupported link format');
      url = new URL(href, SITE_ORIGIN);
      if (url.username || url.password || /[\s\\]/.test(href)) throw new Error('Invalid link');
    } catch {
      notices.push(`Check link format: ${href}. Use a site path or a full website URL.`);
      continue;
    }
    if (url.hostname !== siteHost && url.hostname !== 'redfitness.co.id') {
      if (url.hostname !== 'wa.me' && !url.pathname.startsWith('/maps')) hasExternalLink = true;
      continue;
    }

    const path = url.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    if (path === '/highligth') {
      notices.push('Use the canonical link /highlight instead of /highligth.');
      continue;
    }
    const retiredId = retiredArticlePaths[/** @type {keyof typeof retiredArticlePaths} */ (path)];
    if (retiredId && published) {
      const target = getArticle(retiredId, published.articles);
      if (target) {
        notices.push(`Use the canonical link ${articlePath(target)} instead of ${path}.`);
        continue;
      }
    }
    if (path === draft.pillarPage) hasPillarLink = true;
    if (paths.has(path)) continue;
    if (!published && /^\/(articles|authors)\//.test(path)) continue;
    try {
      if (href === path && paths.has(resolveArticleLink(path, published?.articles ?? []))) continue;
    } catch {
      // A shorthand article ID did not resolve in the loaded catalog.
    }
    notices.push(`Check internal link ${href}. Its destination is outside the known public routes.`);
  }

  if (!hasExternalLink) notices.push('If you make factual claims, cite a reliable source or attribute verified club information near the claim.');
  if (!hasPillarLink) notices.push(`Consider a contextual link to ${draft.pillarPage} where it helps the reader. The separate article CTA is already configured.`);
  return Array.from(new Set(notices));
}
