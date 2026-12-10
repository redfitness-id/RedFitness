import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import PilatesPerformerView from 'src/sections/pilates-performer/view/pilates-performer-view';

// ----------------------------------------------------------------------

export default function PilatesPerformerPage() {
  return (
    <>
      <PilatesPerformerView />
      <ArticlePromo page="/pilates-performer" />
    </>
  );
}
