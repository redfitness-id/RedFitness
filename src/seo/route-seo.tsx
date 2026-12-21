import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
// eslint-disable-next-line import/extensions -- Explicit ESM path shared with Vite and Node.
import { getPublicMetadata, SITE_NAME, SITE_ORIGIN, SOCIAL_IMAGE } from './routes.mjs';

import { healthClubSchema } from './club-schema.mjs';
import { breadcrumbSchema, editorialSchema, organization } from './editorial-schema.mjs';

export default function RouteSeo() {
  const { pathname } = useLocation();
  const metadata = getPublicMetadata(pathname);

  if (!metadata) {
    return (
      <Helmet htmlAttributes={{ lang: 'en' }}>
        <title>{`${SITE_NAME} Indonesia`}</title>
        <meta name="robots" content="noindex" />
      </Helmet>
    );
  }

  const { title, description, canonical, path, language, article, club } = metadata;
  const cover = club?.image_url || article?.image;
  const hasCover = Boolean(cover);
  const socialImage = cover ? new URL(cover, SITE_ORIGIN).href : SOCIAL_IMAGE;
  const schema = (club ? healthClubSchema(club) : editorialSchema(metadata)) ?? (path === '/' ? { '@context': 'https://schema.org', ...organization } : undefined);

  return (
    <Helmet htmlAttributes={{ lang: language }}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={socialImage} />
      {!hasCover && <meta property="og:image:type" content="image/png" />}
      {!hasCover && <meta property="og:image:width" content="512" />}
      {!hasCover && <meta property="og:image:height" content="512" />}
      {!hasCover && <meta property="og:image:alt" content="RED FITNESS logo" />}
      <meta name="twitter:card" content={hasCover ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />
      {!hasCover && <meta name="twitter:image:alt" content="RED FITNESS logo" />}
      {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
      {article && <script type="application/ld+json">{JSON.stringify(breadcrumbSchema(article))}</script>}
    </Helmet>
  );
}
