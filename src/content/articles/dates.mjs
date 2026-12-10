// @ts-check

const formatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeZone: 'UTC' });

/** @param {string} date */
export const formatEditorialDate = date => formatter.format(new Date(date));
