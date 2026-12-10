// @ts-check
import { authorPath, authors } from '../content/articles/authors.mjs';
import { getPublicMetadata, SITE_LOGO, SITE_NAME, SITE_ORIGIN } from './routes.mjs';

export const organization = {
  '@type': 'Organization',
  '@id': `${SITE_ORIGIN}/#organization`,
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: SITE_LOGO,
};

/** @param {(typeof authors)[string]} author */
function authorIdentity(author) {
  const url = SITE_ORIGIN + authorPath(author.slug);
  return {
    '@type': author.type,
    '@id': author === authors['red-fitness'] ? organization['@id'] : `${url}#author`,
    name: author.name,
    url,
    description: author.biography,
    ...(author.image && { [author.type === 'Organization' ? 'logo' : 'image']: SITE_ORIGIN + author.image }),
    ...(author.sameAs?.length && { sameAs: author.sameAs }),
  };
}

/** @param {NonNullable<ReturnType<typeof getPublicMetadata>>} metadata */
export function editorialSchema({ article, author, canonical, description, language }) {
  if (article) {
    const identity = authorIdentity(authors[article.authorId]);
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      image: [SITE_ORIGIN + article.image],
      url: canonical,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      inLanguage: language,
      author: identity,
      publisher: identity['@id'] === organization['@id'] ? { '@id': organization['@id'] } : organization,
      ...(article.datePublished && { datePublished: article.datePublished }),
      ...(article.dateModified && { dateModified: article.dateModified }),
    };
  }
  if (author) {
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: canonical,
      inLanguage: language,
      mainEntity: authorIdentity(author),
    };
  }
  return undefined;
}
