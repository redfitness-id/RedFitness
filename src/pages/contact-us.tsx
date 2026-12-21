import ClubLocationLinks from 'src/sections/clubs/club-location-links';
import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import { ContactView } from 'src/sections/contact/view';

// ----------------------------------------------------------------------

export default function ContactPage() {
  return (
    <>
      <ContactView />
      <ClubLocationLinks service="personalTraining" />
      <ArticlePromo page="/personal-training" />
    </>
  );
}
