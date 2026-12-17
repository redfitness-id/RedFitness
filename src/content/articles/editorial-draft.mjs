// @ts-check

/**
 * @typedef {{
 *   id: string,
 *   articles: import('./index.mjs').Article[],
 *   authors: Record<string, import('./authors.mjs').Author>,
 *   history: Record<string, { rubricSlug: string, keywordSlug: string, datePublished?: string, dateModified?: string }>
 * }} EditorialSnapshot
 */

/** @param {string} url */
export function isEditorialImage(url) {
  if (/^\/(assets|logo)\/[a-zA-Z0-9_/% .-]+$/.test(url) && !url.includes('..')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && !parsed.username && !parsed.password && !parsed.search && !parsed.hash;
  } catch {
    return false;
  }
}

/** @param {string} body */
export const editorialInternalLinks = body =>
  Array.from(body.matchAll(/(!?)\[(?:\\.|[^\]\\])*\]\(([^)]+)\)/g))
    .filter(match => !match[1] && match[2].startsWith('/'))
    .map(match => match[2]);

/** @param {string} title @param {string} [override] */
export function editorialKeywordSlug(title, override = '') {
  if (override.trim()) return override.trim();
  return title.trim().normalize('NFKD').toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'artikel';
}

/** @param {Omit<import('./index.mjs').Article, 'articleId'>} draft */
export function editorialMetadata(draft) {
  return {
    primaryKeyword: draft.primaryKeyword?.trim() || draft.title.trim(),
    secondaryKeywords: draft.secondaryKeywords ?? [],
    topicCluster: draft.topicCluster?.trim() || draft.rubricSlug,
    searchIntent: draft.searchIntent || 'compare',
  };
}
