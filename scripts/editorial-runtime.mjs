import { articlePath, articles, getArticle } from '../src/content/articles/index.mjs';
import { authors } from '../src/content/articles/authors.mjs';
import snapshot from '../src/content/articles/published-snapshot.mjs';
import { buildLinkCoverage } from '../src/content/articles/graph.mjs';
import { publicPaths } from '../src/seo/routes.mjs';
import { editorialInternalLinks } from '../src/content/articles/editorial-draft.mjs';
import { cleanArticle, cleanAuthor } from './editorial-cms.mjs';

export const starterCatalog = { articles, authors, history: snapshot?.history ?? {}, revisions: {} };
export const isEligibleArticleId = id => /^a\d{4,15}$/.test(id ?? '') && !['a0009', 'a0010'].includes(id);

function canonicalIdentity({ rubricSlug, keywordSlug, datePublished, dateModified }) {
  return { rubricSlug, keywordSlug, datePublished, dateModified };
}

export function publicationStatus(catalog, id) {
  const live = getArticle(id, catalog.articles);
  const identity = live ?? catalog.history[id];
  return { published: Boolean(live), identity: identity ? canonicalIdentity(identity) : null };
}

export function withdrawalCandidate(current, id) {
  const article = getArticle(id, current.articles);
  if (!article) return null;
  return {
    ...current,
    articles: current.articles.filter(item => item.articleId !== id),
    history: { ...current.history, [id]: canonicalIdentity(article) },
  };
}

export function publicationCandidate(current, row, authorDocuments, date) {
  if (!isEligibleArticleId(row.article_id) || row.status !== 'review') {
    throw new Error('Only an eligible reviewed article can be published.');
  }
  const article = cleanArticle({ ...row.document, articleId: row.article_id });
  const prior = getArticle(row.article_id, current.articles);
  const identity = prior ?? current.history[row.article_id];
  if (identity && (article.keywordSlug !== identity.keywordSlug || article.rubricSlug !== identity.rubricSlug)) {
    throw new Error('The published canonical URL is locked.');
  }

  article.datePublished = identity?.datePublished ?? date;
  if (date < (identity?.dateModified ?? article.datePublished)) throw new Error('The publication date precedes the existing revision.');
  if (date > article.datePublished && identity && current.revisions[article.articleId] !== row.revision) article.dateModified = date;
  else if (identity?.dateModified) article.dateModified = identity.dateModified;

  const people = { ...current.authors };
  for (const id of [article.authorId, article.reviewedByAuthorId].filter(Boolean)) {
    if (Object.hasOwn(people, id)) continue;
    const document = authorDocuments.find(author => author.author_id === id)?.document;
    if (!document) throw new Error('Select an existing author or reviewer.');
    people[id] = cleanAuthor(id, document);
  }
  const next = {
    articles: prior ? current.articles.map(item => item.articleId === article.articleId ? article : item)
      : [...current.articles, article],
    authors: people,
    history: { ...current.history, [article.articleId]: canonicalIdentity(article) },
    revisions: { ...current.revisions, [article.articleId]: row.revision },
  };
  // The index and author page already link new articles, even when older articles do not.
  const visible = publicCatalog(next);
  buildLinkCoverage(publicPaths(visible), visible, false);
  return { catalog: next, canonicalPath: articlePath(article) };
}

export function publicCatalog(catalog) {
  const active = new Set(catalog.articles.map(article => article.articleId));
  const retired = Object.entries(catalog.history).filter(([id]) => !active.has(id));
  const hiddenIds = new Set(retired.map(([id]) => id));
  const hiddenPaths = new Set(retired.flatMap(([articleId, identity]) =>
    [`/articles/${articleId}`, articlePath({ ...identity, articleId })]));
  const visible = catalog.articles.map(article => {
    if (!retired.length) return article;
    // Withdrawn references stay in the stored revision and can return on republish.
    const body = article.body.replace(/(!?)\[((?:\\.|[^\]\\])*)\]\(([^)]+)\)/g,
      (link, image, label, target) => !image && hiddenPaths.has(target) ? label : link);
    return {
      ...article, body, internalLinkTargets: editorialInternalLinks(body),
      ...(article.relatedArticleIds && { relatedArticleIds: article.relatedArticleIds.filter(id => !hiddenIds.has(id)) }),
    };
  });
  const credited = new Set(visible.flatMap(article => [article.authorId, article.reviewedByAuthorId]));
  return { articles: visible, authors: Object.fromEntries(Object.entries(catalog.authors).filter(([id]) => credited.has(id))) };
}
