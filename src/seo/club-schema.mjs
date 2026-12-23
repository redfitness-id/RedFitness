// @ts-check
import { clubMapUrl, clubPath } from '../content/club-pages.mjs';
import { SITE_ORIGIN } from './routes.mjs';
import { organization } from './editorial-schema.mjs';

/** @param {typeof import('../content/club-pages.mjs').clubPages[number]} club */
export const healthClubId = club => SITE_ORIGIN + clubPath(club) + '#club';

/** @param {typeof import('../content/club-pages.mjs').clubPages[number]} club */
export function healthClubSchema(club) {
  const url = SITE_ORIGIN + clubPath(club);
  return {
    '@context': 'https://schema.org',
    '@type': 'HealthClub',
    '@id': healthClubId(club),
    name: club.name,
    url,
    image: club.image_url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: club.address,
      addressLocality: club.city,
      postalCode: club.address.match(/\b\d{5}$/)?.[0],
      addressCountry: 'ID',
    },
    hasMap: clubMapUrl(club),
    parentOrganization: { '@type': 'Organization', '@id': organization['@id'], name: organization.name, url: organization.url },
  };
}
