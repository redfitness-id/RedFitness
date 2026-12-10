import { Link as RouterLink, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { articlePath, getArticle, rubrics } from 'src/content/articles/index.mjs';
import InquiryInfoLink from 'src/routes/components/inquiry-info-link';

const destinations = {
  membership: { href: '/membership', label: 'Lihat Pilihan Membership' },
  clubs: { href: '/clubs', label: 'Cari Klub RED FITNESS' },
  training: { href: '/personal-training', label: 'Lihat Personal Training' },
  pilates: { href: '/pilates-performer', label: 'Lihat Pilates Performer' },
} as const;

export default function ArticlePage() {
  const { slug } = useParams();
  const article = getArticle(slug ?? '');
  if (!article) {
    return (
      <Container sx={{ py: 10, pr: { xs: 8, lg: 3 } }}>
        <Typography variant="h2" component="h1">Artikel tidak ditemukan</Typography>
        <Link component={RouterLink} to="/articles">Kembali ke semua artikel</Link>
      </Container>
    );
  }

  const destination = destinations[article.destination];

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff' }}>
      <Container maxWidth="md" component="article" sx={{ py: { xs: 4, md: 8 }, pr: { xs: 8, lg: 3 } }}>
        <Link component={RouterLink} to="/articles" color="inherit" underline="always" variant="body2">
          ← Semua artikel
        </Link>
        <Typography variant="overline" sx={{ display: 'block', mt: 3, color: '#ff777a' }}>{rubrics[article.rubric]}</Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: '2.15rem', sm: '3rem', md: '3.7rem' }, fontWeight: 900, lineHeight: 1.12 }}>
          {article.title}
        </Typography>
        <Typography sx={{ mt: 2, mb: 1.5, color: '#dedede', fontSize: { xs: '1.05rem', md: '1.2rem' } }}>{article.description}</Typography>
        <Typography variant="body2" sx={{ color: '#bcbcbc' }}>Oleh RED FITNESS</Typography>
        <Box component="img" src={article.image} alt="" sx={{ display: 'block', width: 1, aspectRatio: '16 / 7', objectFit: 'cover', mt: 3 }} />
        <Box sx={{
          color: '#dedede', fontSize: { xs: '1rem', md: '1.0625rem' }, lineHeight: 1.8,
          '& h2': { color: '#fff', fontSize: { xs: '1.375rem', md: '1.625rem' }, lineHeight: 1.3, mt: 4, mb: 1 },
          '& p': { my: 1.5 },
          '& li': { mb: 0.75 },
          '& ul, & ol': { pl: 3 },
        }}>
          <ReactMarkdown components={{
            a: ({ href, children }) => (
              <Link component={RouterLink} to={href ?? '/articles'} sx={{ color: '#ff8486' }}>{children}</Link>
            ),
          }}>
            {article.body.trim()}
          </ReactMarkdown>
        </Box>
        <Box sx={{ mt: 5, p: { xs: 2.5, md: 4 }, bgcolor: '#171111', borderLeft: '3px solid #DF2026' }}>
          <Button
            component={InquiryInfoLink}
            href={destination.href}
            variant="contained"
            sx={{ bgcolor: '#b51b20', color: '#fff', '&:hover': { bgcolor: '#8f1419' }, whiteSpace: 'normal' }}
          >
            {destination.label}
          </Button>
        </Box>
        <Box component="section" sx={{ mt: 5 }} aria-labelledby="related-articles">
          <Typography id="related-articles" variant="h5" component="h2">Artikel terkait</Typography>
          <Stack component="ul" spacing={1} sx={{ pl: 2.5, color: '#ff8486' }}>
            {article.related.map(relatedSlug => {
              const related = getArticle(relatedSlug);
              return related && (
                <li key={relatedSlug}>
                  <Link component={RouterLink} to={articlePath(relatedSlug)} sx={{ color: '#ff8486' }}>{related.title}</Link>
                </li>
              );
            })}
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
