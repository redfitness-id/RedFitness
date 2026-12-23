import { clubPages, clubPath } from '../content/club-pages.mjs';
import { eligibleClubs, services } from '../sections/clubs/whatsapp-routing';
import type { Service } from '../sections/clubs/whatsapp-routing';
import { healthClubId, healthClubSchema } from './club-schema.mjs';
import { organization } from './editorial-schema.mjs';
import { getPublicMetadata, SITE_ORIGIN } from './routes.mjs';

const serviceRoutes = new Map<string, Service>([
  ['/membership', 'membership'],
  ['/personal-training', 'personalTraining'],
  ['/pilates-performer', 'pilates'],
]);

export function commercialSchema({ path, canonical, description, club }: NonNullable<ReturnType<typeof getPublicMetadata>>) {
  if (club) return healthClubSchema(club);
  if (path === '/') return { '@context': 'https://schema.org', ...organization };
  if (path === '/clubs') return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${canonical}#club-locations`,
    name: 'RED FITNESS Gym Locations',
    itemListElement: clubPages.map((location, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: { '@id': healthClubId(location), url: SITE_ORIGIN + clubPath(location) },
    })),
  };
  const service = serviceRoutes.get(path);
  if (!service) return undefined;

  const locations = new Set(eligibleClubs(service).map(contact => contact.key));
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${canonical}#service`,
    url: canonical,
    name: services[service],
    description,
    provider: { '@id': organization['@id'] },
    availableChannel: clubPages.filter(location => locations.has(location.contactKey)).map(location => ({
      '@type': 'ServiceChannel',
      serviceUrl: `${SITE_ORIGIN}${clubPath(location)}?service=${service}#club-inquiry`,
      serviceLocation: { '@type': 'HealthClub', '@id': healthClubId(location), name: location.name },
    })),
  };
}
