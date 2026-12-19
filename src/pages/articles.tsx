import { Link as RouterLink, useSearchParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { articlePath, articles, rubrics, rubricSlugs } from 'src/content/articles/index.mjs';

import { articleCardImage, newestArticles } from 'src/content/articles/hub.mjs';

type Rubric = keyof typeof rubrics;
const filterOptions = Object.entries(rubrics) as [Rubric, string][];

export default function ArticlesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rubric = filterOptions.find(([key]) => rubricSlugs[key] === searchParams.get('rubric'))?.[0] ?? '';
  const visibleArticles = newestArticles(rubric ? articles.filter(article => article.rubric === rubric) : articles);

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff' }}>
      <Box sx={{
        borderBottom: '1px solid #482022',
        background: 'linear-gradient(90deg, #080808 18%, rgba(8,8,8,.88) 48%, rgba(8,8,8,.45)), url(/assets/background/home/9.webp) center 45% / cover',
      }}>
        <Container maxWidth="lg" sx={{ py: { xs: 6, sm: 9, md: 11 }, pr: { xs: 8, lg: 3 } }}>
          <Typography variant="h1" sx={{ maxWidth: 760, fontSize: { xs: '2.75rem', sm: '4.4rem' }, fontWeight: 900, lineHeight: 1.02 }}>
            Panduan <Box component="span" sx={{ color: '#f34d51', fontStyle: 'italic' }}>Latihan</Box>
          </Typography>
          <Typography sx={{ mt: 2.5, maxWidth: 530, color: '#ddd', fontSize: { xs: '1rem', md: '1.125rem' } }}>
            Baca panduan RED FITNESS untuk memilih gym, memulai latihan, dan menyiapkan kunjungan pertama.
          </Typography>
        </Container>
      </Box>
      <Container maxWidth="lg" sx={{ pt: { xs: 3, md: 5 }, pb: { xs: 10, md: 12 }, pr: { xs: 8, lg: 3 } }}>
        <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} role="group" aria-label="Filter rubrik">
          {[['', 'Semua'], ...filterOptions].map(([value, label]) => (
            <Chip
              key={value}
              component="button"
              type="button"
              label={label}
              aria-pressed={rubric === value}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                if (value) next.set('rubric', rubricSlugs[value as Rubric]);
                else next.delete('rubric');
                setSearchParams(next, { preventScrollReset: true });
              }}
              sx={{
                borderRadius: 1,
                minHeight: 36,
                border: '1px solid',
                borderColor: rubric === value ? '#f04b50' : '#454545',
                bgcolor: rubric === value ? '#a8171c' : '#151515',
                color: '#fff',
                '&:hover, &.Mui-focusVisible': { bgcolor: rubric === value ? '#a8171c' : '#333' },
                '&:focus-visible': { outline: '2px solid #fff', outlineOffset: 2 },
              }}
            />
          ))}
        </Stack>
        <Typography role="status" variant="body2" sx={{ color: '#bcbcbc', my: 2.5 }}>
          {visibleArticles.length} artikel
        </Typography>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))', lg: 'repeat(3, minmax(0, 1fr))' }, gap: 3 }}>
          {visibleArticles.map(article => (
            <Box key={article.articleId} component="article" sx={{ bgcolor: '#111', border: '1px solid #292929', overflow: 'hidden' }}>
              <Box component="img" loading="lazy" src={articleCardImage(article.image)} alt="" sx={{ width: 1, aspectRatio: '16 / 8', display: 'block', objectFit: 'cover' }} />
              <Box sx={{ p: 3 }}>
                <Typography variant="overline" sx={{ color: '#ff777a' }}>{rubrics[article.rubric]}</Typography>
                <Typography variant="h5" component="h2" sx={{ mt: 0.5, mb: 1 }}>
                  <Link component={RouterLink} to={articlePath(article)} color="inherit" underline="hover">
                    {article.title}
                  </Link>
                </Typography>
                <Typography variant="body2" sx={{ color: '#c1c1c1' }}>{article.description}</Typography>
              </Box>
            </Box>
          ))}
        </Box>
      </Container>
    </Box>
  );
}
