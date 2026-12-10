import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import ClassesView from 'src/sections/classes/view/classes-view';

// ----------------------------------------------------------------------

export default function ClassesPage() {
  return (
    <>
      <ClassesView />
      <ArticlePromo page="/classes" />
    </>
  );
}
