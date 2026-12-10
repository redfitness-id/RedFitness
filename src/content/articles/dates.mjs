// @ts-check

const formatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });

/** @param {string} date */
export const formatEditorialDate = date => formatter.format(new Date(date));

/** @param {Pick<(typeof import('./index.mjs').articles)[number], 'datePublished' | 'dateModified'>} article */
export function editorialUpdate({ datePublished, dateModified }) {
  return dateModified && (!datePublished || dateModified > datePublished) ? dateModified : undefined;
}
