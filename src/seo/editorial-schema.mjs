// @ts-check
import { articleBreadcrumbs } from '../content/articles/breadcrumbs.mjs';
import { editorialUpdate } from '../content/articles/dates.mjs';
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
    '@id': author.slug === 'red-fitness' ? organization['@id'] : `${url}#author`,
    name: author.name,
    url,
    description: author.biography,
    ...(author.image && { [author.type === 'Organization' ? 'logo' : 'image']: new URL(author.image, SITE_ORIGIN).href }),
    ...(author.sameAs?.length && { sameAs: author.sameAs }),
  };
}

/** @param {NonNullable<ReturnType<typeof getPublicMetadata>>} metadata @param {typeof authors} [people] */
export function editorialSchema({ article, author, canonical, description, language }, people = authors) {
  if (article) {
    const updated = editorialUpdate(article);
    const identity = authorIdentity(people[article.authorId]);
    return {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: article.title,
      description,
      ...(article.image ? { image: [new URL(article.image, SITE_ORIGIN).href] } : {}),
      url: canonical,
      mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
      inLanguage: language,
      author: identity,
      publisher: identity['@id'] === organization['@id'] ? { '@id': organization['@id'] } : organization,
      ...(article.datePublished && { datePublished: article.datePublished }),
      ...(updated && { dateModified: updated }),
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

/** @param {(typeof import('../content/articles/index.mjs').articles)[number]} article */
export function breadcrumbSchema(article) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: articleBreadcrumbs(article).map(({ label, path }, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: label,
      item: SITE_ORIGIN + path,
    })),
  };
}
