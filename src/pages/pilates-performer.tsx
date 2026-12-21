import ClubLocationLinks from 'src/sections/clubs/club-location-links';
import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import PilatesPerformerView from 'src/sections/pilates-performer/view/pilates-performer-view';

// ----------------------------------------------------------------------

export default function PilatesPerformerPage() {
  return (
    <>
      <PilatesPerformerView />
      <ClubLocationLinks service="pilates" />
      <ArticlePromo page="/pilates-performer" />
    </>
  );
}
