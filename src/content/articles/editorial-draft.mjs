// @ts-check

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
  Array.from(body.matchAll(/\]\(([^)]+)\)/g), match => match[1]).filter(target => target.startsWith('/'));
