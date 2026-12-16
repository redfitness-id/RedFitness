import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
// eslint-disable-next-line import/extensions -- Explicit ESM path shared with Vite and Node.
import { getPublicMetadata, SITE_NAME, SITE_ORIGIN, SOCIAL_IMAGE } from './routes.mjs';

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

  const { title, description, canonical, path, language, article } = metadata;
  const socialImage = article?.image ? new URL(article.image, SITE_ORIGIN).href : SOCIAL_IMAGE;
  const schema = editorialSchema(metadata) ?? (path === '/' ? { '@context': 'https://schema.org', ...organization } : undefined);

  const indonesianCommercial = ['/', '/membership', '/personal-training', '/clubs', '/classes',
    '/timetable', '/pilates-performer', '/red-seitai'].includes(path);

  return (
    <Helmet htmlAttributes={{ lang: indonesianCommercial ? 'id' : language }}>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={socialImage} />
      {!article && <meta property="og:image:type" content="image/png" />}
      {!article && <meta property="og:image:width" content="512" />}
      {!article && <meta property="og:image:height" content="512" />}
      {!article && <meta property="og:image:alt" content="RED FITNESS logo" />}
      <meta name="twitter:card" content={article ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />
      {!article && <meta name="twitter:image:alt" content="RED FITNESS logo" />}
      {schema && <script type="application/ld+json">{JSON.stringify(schema)}</script>}
      {article && <script type="application/ld+json">{JSON.stringify(breadcrumbSchema(article))}</script>}
    </Helmet>
  );
}
