// @ts-check
import { articlePath, getArticle } from './index.mjs';
import snapshot from './published-snapshot.mjs';

// Origin paths are permanent aliases for retired URLs, keyed to a stable article ID.
export const retiredArticlePaths = {
  '/articles/pertanyaan-sebelum-daftar-membership-gym': 'a0001',
  '/articles/cara-memilih-gym-dekat-rumah-atau-kantor': 'a0002',
  '/articles/persiapan-sesi-pertama-personal-trainer': 'a0003',
  '/articles/persiapan-reformer-pilates-pertama': 'a0004',
  '/articles/cara-baca-jadwal-kelas-gym': 'a0005',
  '/articles/rencana-gym-minggu-pertama-untuk-pemula': 'a0006',
  '/articles/catatan-latihan-dan-hari-istirahat': 'a0007',
  '/articles/rutinitas-gym-untuk-pekerja-kantoran': 'a0008',
};

export function articleRedirects() {
  return Object.entries(retiredArticlePaths).map(([source, id]) => {
    const history = snapshot?.history[id];
    const article = getArticle(id) ?? (history && { ...history, articleId: id });
    if (!article) throw new Error(`Unknown redirect target: ${source} -> ${id}`);
    return { source, destination: articlePath(article), permanent: true };
  });
}
