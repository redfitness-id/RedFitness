// @ts-check
import { articlePath, articles, getArticle, resolveArticleLink, rubricPath, rubrics } from './index.mjs';
import { authorPath, authors } from './authors.mjs';
import { editorialInternalLinks } from './editorial-draft.mjs';

export const pillars = {
  '/membership': { label: 'Lihat Pilihan Membership', guide: 'a0001' },
  '/clubs': { label: 'Cari Klub RED FITNESS', guide: 'a0002' },
  '/personal-training': { label: 'Lihat Personal Training', guide: 'a0003' },
  '/pilates-performer': { label: 'Lihat Pilates Performer', guide: 'a0004' },
};

export const commercialGuides = {
  '/membership': pillars['/membership'].guide,
  '/clubs': pillars['/clubs'].guide,
  '/personal-training': pillars['/personal-training'].guide,
  '/pilates-performer': pillars['/pilates-performer'].guide,
  '/classes': 'a0005',
};

/** @typedef {(typeof articles)[number]} Article */

/** @param {Article} source @param {Article} target */
function relevance(source, target) {
  const sameRubric = source.rubric === target.rubric;
  const sameCluster = source.topicCluster === target.topicCluster;
  const samePillar = source.pillarPage === target.pillarPage;
  if (!sameRubric && !sameCluster && !samePillar) return 0;
  return Number(sameCluster) * 8 + Number(sameRubric) * 4 + Number(samePillar) * 2
    + Number(source.searchIntent === target.searchIntent);
}

/** @param {Article} article @param {Article[]} [items] */
export function relatedArticleIds(article, items = articles) {
  if (article.relatedArticleIds) return article.relatedArticleIds;

  return items
    .filter(candidate => candidate.articleId !== article.articleId && !article.internalLinkTargets.includes(`/articles/${candidate.articleId}`))
    .map(candidate => ({ id: candidate.articleId, score: relevance(article, candidate) }))
    .filter(candidate => candidate.score > 0)
    .sort((left, right) => right.score - left.score || (left.id < right.id ? -1 : 1))
    .slice(0, 2)
    .map(candidate => candidate.id);
}

/** @param {Article} article @param {{articles: Article[], authors: typeof authors}} [catalog] */
export function articleLinks(article, catalog = { articles, authors }) {
  return {
    author: catalog.authors[article.authorId],
    pillar: { href: article.pillarPage, label: pillars[article.pillarPage].label },
    related: relatedArticleIds(article, catalog.articles).map(id => {
      const target = getArticle(id, catalog.articles);
      if (!target) throw new Error(`Unknown related article ${id} on ${article.articleId}`);
      return target;
    }),
  };
}

/** @param {(typeof authors)[string]} author @param {Article[]} [items] */
export const articlesByAuthor = (author, items = articles) => items.filter(article => article.authorId === author.slug);

/** @param {string[]} publicPaths @param {{articles: Article[], authors: typeof authors}} [catalog] @param {boolean} [requireContextualLinks] */
export function buildLinkCoverage(publicPaths, catalog = { articles, authors }, requireContextualLinks = true) {
  const { articles: items, authors: people } = catalog;
  const known = new Set(publicPaths);
  if (known.size !== publicPaths.length) throw new Error('Duplicate public editorial URL');
  const articleUrls = items.map(articlePath);
  if (new Set(items.map(article => article.articleId)).size !== items.length) {
    throw new Error('Duplicate article ID');
  }
  for (const field of /** @type {const} */ (['title', 'description', 'primaryKeyword'])) {
    if (new Set(items.map(article => article[field].trim().toLowerCase())).size !== items.length) {
      throw new Error(`Duplicate editorial ${field}`);
    }
  }
  const guideEdges = Object.entries(commercialGuides).flatMap(([from, id]) => {
    const guide = getArticle(id, catalog.articles);
    return guide ? [[from, articlePath(guide)]] : [];
  });
  const edges = [
    ...articleUrls.map(to => ['/articles', to]),
    ...guideEdges,
  ];
  const contextualInbound = new Map(articleUrls.map(url => [url, 0]));
  for (const [, to] of guideEdges) contextualInbound.set(to, (contextualInbound.get(to) ?? 0) + 1);

  for (const [id, author] of Object.entries(people)) {
    const works = articlesByAuthor(author, items);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(author.slug) || !author.name.trim() || !author.role.trim()
      || !author.biography.trim() || (!works.length && !items.some(article => article.reviewedByAuthorId === id))) throw new Error(`Invalid or unused author: ${id}`);
    edges.push([authorPath(author.slug), '/articles']);
    for (const work of works) edges.push([authorPath(author.slug), articlePath(work)]);
  }

  const details = items.map(article => {
    const from = articlePath(article);
    if (!/^a\d{4,}$/.test(article.articleId)
      || ![article.rubricSlug, article.keywordSlug].every(part => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(part))
      || !people[article.authorId] || !Object.hasOwn(rubrics, article.rubric)
      || !Object.hasOwn(pillars, article.pillarPage) || !article.topicCluster.trim()
      || !article.primaryKeyword.trim() || !article.secondaryKeywords.length || !article.directAnswer.trim()) {
      throw new Error(`Invalid article metadata: ${from}`);
    }
    if (article.reviewedByAuthorId && (!people[article.reviewedByAuthorId] || article.reviewedByAuthorId === article.authorId)) {
      throw new Error(`Invalid reviewer: ${from}`);
    }
    for (const date of [article.datePublished, article.dateModified].filter(Boolean)) {
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date).toISOString().slice(0, 10) !== date) {
        throw new Error(`Invalid editorial date: ${from}`);
      }
    }
    if (article.datePublished && article.dateModified && article.dateModified < article.datePublished) {
      throw new Error(`Update precedes publication: ${from}`);
    }

    const inline = editorialInternalLinks(article.body);
    if (inline.join('\n') !== article.internalLinkTargets.join('\n')) throw new Error(`Undeclared or unused inline links: ${from}`);
    const { author, pillar, related } = articleLinks(article, catalog);
    const contextual = [...inline.map(target => resolveArticleLink(target, items)), ...related.map(articlePath)];
    for (const to of contextual) if (contextualInbound.has(to)) contextualInbound.set(to, (contextualInbound.get(to) ?? 0) + 1);
    const reviewer = article.reviewedByAuthorId && people[article.reviewedByAuthorId];
    edges.push(...['/', '/articles', rubricPath(article.rubric), authorPath(author.slug), pillar.href, ...contextual].map(to => [from, to]));
    if (reviewer) edges.push([from, authorPath(reviewer.slug)]);
    return { path: from, author: authorPath(author.slug), pillar: pillar.href,
      related: related.map(item => item.articleId), selection: article.relatedArticleIds ? 'curated' : 'ranked' };
  });

  // A hub and an author profile provide guaranteed discovery. Require at least one
  // contextual inbound link as well so articles are discoverable from relevant pages.
  const orphanArticles = articleUrls.filter(path => !contextualInbound.get(path));
  const unique = new Set();
  for (const [from, to] of edges) {
    const key = `${from} -> ${to}`;
    if (!known.has(from) || !known.has(to.split('?')[0]) || from === to || unique.has(key)) throw new Error(`Invalid editorial link: ${key}`);
    unique.add(key);
  }
  if (requireContextualLinks && orphanArticles.length) throw new Error(`Articles without contextual inbound links: ${orphanArticles.join(', ')}`);

  return { articleCount: articleUrls.length, authorCount: Object.keys(people).length,
    commercialGuideCount: guideEdges.length, linkCount: unique.size, orphanArticles,
    articles: details.map(item => ({ ...item, contextualInbound: contextualInbound.get(item.path) })) };
}
