// @ts-check

/** @param {import('./index.mjs').Article[]} articles */
export function newestArticles(articles) {
  return [...articles].sort((a, b) =>
    (b.datePublished ?? '').localeCompare(a.datePublished ?? '') ||
    (b.dateModified ?? '').localeCompare(a.dateModified ?? '') ||
    b.articleId.length - a.articleId.length || b.articleId.localeCompare(a.articleId));
}

/** @param {string} [image] */
export function articleCardImage(image) {
  return image?.trim() || '/assets/background/home/9.webp';
}
