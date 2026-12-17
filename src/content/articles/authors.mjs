// @ts-check
import publishedSnapshot from './published-snapshot.mjs';

export const RED_FITNESS_LOGO = '/assets/Asset%201.webp';

/**
 * @typedef {{
 *   slug: string,
 *   name: string,
 *   type: 'Person' | 'Organization',
 *   role: string,
 *   biography: string,
 *   image?: string,
 *   sameAs?: string[],
 * }} Author
 */

/** @type {Record<string, Author>} */
const repositoryAuthors = {
  'red-fitness': {
    slug: 'red-fitness',
    name: 'RED FITNESS',
    type: 'Organization',
    role: 'Penerbit Panduan Latihan',
    biography: 'RED FITNESS menerbitkan panduan tentang cara memilih klub dan membership, menyiapkan sesi Personal Training atau Pilates, serta menggunakan jadwal kelas dan direktori klub.',
    image: RED_FITNESS_LOGO,
  },
};

export const authors = publishedSnapshot?.authors ?? repositoryAuthors;

/** @param {string} slug */
export const authorPath = slug => `/authors/${slug}`;

/** @param {string} slug @param {Record<string, Author>} [people] */
export const getAuthor = (slug, people = authors) => Object.values(people).find(author => author.slug === slug.toLowerCase());
