// @ts-check
import { rubricSlugs } from './index.mjs';

/** @param {(typeof import('./index.mjs').articles)[number]} article */
export function articleAnalytics(article) {
  return {
    article_id: article.articleId,
    article_rubric: rubricSlugs[article.rubric],
    article_slug: article.keywordSlug,
    content_type: 'article',
    article_author: article.authorId,
  };
}
