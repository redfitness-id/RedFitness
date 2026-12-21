import ClubLocationLinks from 'src/sections/clubs/club-location-links';
import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import { AboutView } from 'src/sections/about/view';

// ----------------------------------------------------------------------

export default function AboutPage() {
  return (
    <>
      <AboutView />
      <ClubLocationLinks service="membership" />
      <ArticlePromo page="/membership" />
    </>
  );
}
