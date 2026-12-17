import { articlePath, articles, getArticle } from '../src/content/articles/index.mjs';
import { authors } from '../src/content/articles/authors.mjs';
import snapshot from '../src/content/articles/published-snapshot.mjs';
import { buildLinkCoverage } from '../src/content/articles/graph.mjs';
import { publicPaths } from '../src/seo/routes.mjs';
import { cleanArticle, cleanAuthor } from './editorial-cms.mjs';

export const starterCatalog = { articles, authors, history: snapshot?.history ?? {}, revisions: {} };
export const isEligibleArticleId = id => /^a\d{4,15}$/.test(id ?? '') && !['a0009', 'a0010'].includes(id);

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
  if (date > article.datePublished && prior) article.dateModified = date;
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
    history: { ...current.history },
    revisions: { ...current.revisions, [article.articleId]: row.revision },
  };
  // The index and author page already link new articles, even when older articles do not.
  buildLinkCoverage(publicPaths(next), next, false);
  return { catalog: next, canonicalPath: articlePath(article) };
}

export function publicCatalog(catalog) {
  return { articles: catalog.articles, authors: catalog.authors };
}
