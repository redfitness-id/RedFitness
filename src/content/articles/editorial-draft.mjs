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
