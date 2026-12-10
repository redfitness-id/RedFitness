import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router-dom';
// eslint-disable-next-line import/extensions -- Explicit ESM path shared with Vite and Node.
import { getPublicMetadata, SITE_LOGO, SITE_NAME, SITE_ORIGIN, SOCIAL_IMAGE } from './routes.mjs';

const organization = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: SITE_NAME,
  url: `${SITE_ORIGIN}/`,
  logo: SITE_LOGO,
};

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
  const socialImage = article ? `${SITE_ORIGIN}${article.image}` : SOCIAL_IMAGE;
  const articleSchema = article && {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description,
    image: [socialImage],
    url: canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    inLanguage: language,
    author: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_ORIGIN}/` },
    publisher: organization,
  };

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
      {!article && <meta property="og:image:type" content="image/png" />}
      {!article && <meta property="og:image:width" content="512" />}
      {!article && <meta property="og:image:height" content="512" />}
      {!article && <meta property="og:image:alt" content="RED FITNESS logo" />}
      <meta name="twitter:card" content={article ? 'summary_large_image' : 'summary'} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={socialImage} />
      {!article && <meta name="twitter:image:alt" content="RED FITNESS logo" />}
      {articleSchema && <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>}
      {path === '/' && <script type="application/ld+json">{JSON.stringify(organization)}</script>}
    </Helmet>
  );
}
