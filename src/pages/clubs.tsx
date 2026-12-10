import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import CLubsView from 'src/sections/clubs/view/clubs-view';
// ----------------------------------------------------------------------

export default function ClubsPage() {
  return (
    <>
      <CLubsView />
      <ArticlePromo page="/clubs" />
    </>
  );
}
