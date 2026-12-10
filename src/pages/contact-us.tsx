import ArticlePromo from 'src/sections/articles/article-promo';
// sections
import { ContactView } from 'src/sections/contact/view';

// ----------------------------------------------------------------------

export default function ContactPage() {
  return (
    <>
      <ContactView />
      <ArticlePromo slug="persiapan-sesi-pertama-personal-trainer" />
    </>
  );
}
