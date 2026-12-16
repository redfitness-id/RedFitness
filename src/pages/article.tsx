import { Link as RouterLink, useLocation } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Box from '@mui/material/Box';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { articlePath, articleMarkdown, getArticleByPath, rubrics } from 'src/content/articles/index.mjs';
import InquiryInfoLink from 'src/routes/components/inquiry-info-link';

import { authorPath, authors } from 'src/content/articles/authors.mjs';
import { articleLinks } from 'src/content/articles/graph.mjs';
import { articleBreadcrumbs } from 'src/content/articles/breadcrumbs.mjs';
import { editorialUpdate, formatEditorialDate } from 'src/content/articles/dates.mjs';

export default function ArticlePage() {
  const { pathname } = useLocation();
  const article = getArticleByPath(pathname.toLowerCase().replace(/\/+$/, ''));
  if (!article) {
    return (
      <Container sx={{ py: 10, pr: { xs: 8, lg: 3 } }}>
        <Typography variant="h2" component="h1">Artikel tidak ditemukan</Typography>
        <Link component={RouterLink} to="/articles">Kembali ke semua artikel</Link>
      </Container>
    );
  }

  const { author, pillar, related } = articleLinks(article);
  const updated = editorialUpdate(article);
  const reviewer = article.reviewedByAuthorId && authors[article.reviewedByAuthorId];

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff' }}>
      <Container maxWidth="md" component="article" sx={{ py: { xs: 4, md: 8 }, pr: { xs: 8, lg: 3 } }}>
        <Breadcrumbs aria-label="Jejak navigasi" separator="›" sx={{
          color: '#cbcbcb',
          fontSize: '0.875rem',
          '& .MuiBreadcrumbs-li:last-child': { flexBasis: { xs: '100%', sm: 'auto' } },
          '& .MuiBreadcrumbs-separator:nth-last-child(2)': { display: { xs: 'none', sm: 'flex' } },
        }}>
          {articleBreadcrumbs(article).map(({ label, path }, index, crumbs) =>
            index === crumbs.length - 1 ? (
              <Typography key={path} component="span" variant="body2" aria-current="page">{label}</Typography>
            ) : (
              <Link key={path} component={RouterLink} to={path} color="inherit">{label}</Link>
            )
          )}
        </Breadcrumbs>
        <Typography variant="overline" sx={{ display: 'block', mt: 3, color: '#ff777a' }}>{rubrics[article.rubric]}</Typography>
        <Typography variant="h1" sx={{ mt: 1, fontSize: { xs: '2.15rem', sm: '3rem', md: '3.7rem' }, fontWeight: 900, lineHeight: 1.12 }}>
          {article.title}
        </Typography>
        <Typography sx={{ mt: 2, mb: 1.5, color: '#dedede', fontSize: { xs: '1.05rem', md: '1.2rem' } }}>{article.description}</Typography>
        <Box sx={{ color: '#cbcbcb', pb: 1 }}>
          <Typography variant="body2">
            Oleh <Link component={RouterLink} to={authorPath(author.slug)} color="inherit">{author.name}</Link>
            {' · '}{author.role}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.75, maxWidth: 680 }}>{author.biography}</Typography>
          {article.datePublished && <Typography variant="body2">Diterbitkan: <time dateTime={article.datePublished}>{formatEditorialDate(article.datePublished)}</time></Typography>}
          {updated && <Typography variant="body2">Terakhir diperbarui: <time dateTime={updated}>{formatEditorialDate(updated)}</time></Typography>}
          {reviewer && <Typography variant="body2">Ditinjau oleh <Link component={RouterLink} to={authorPath(reviewer.slug)} color="inherit">{reviewer.name}</Link></Typography>}
        </Box>
        {article.image && <Box component="img" src={article.image} alt={article.imageAlt ?? ''} sx={{ display: 'block', width: 1, aspectRatio: '16 / 7', objectFit: 'cover', mt: 3 }} />}
        {article.image && article.imageCaption && <Typography variant="caption" component="p" sx={{ mt: 1, color: '#ccc' }}>{article.imageCaption}</Typography>}
        {article.directAnswer.trim() && <Typography sx={{ mt: 3, p: 2.5, borderLeft: '3px solid #DF2026', bgcolor: '#171111', lineHeight: 1.7 }}>
          {article.directAnswer}
        </Typography>}
        <Box sx={{
          color: '#dedede', fontSize: { xs: '1rem', md: '1.0625rem' }, lineHeight: 1.8,
          '& h2': { color: '#fff', fontSize: { xs: '1.375rem', md: '1.625rem' }, lineHeight: 1.3, mt: 4, mb: 1 },
          '& h3': { color: '#fff', fontSize: '1.15rem', mt: 2.5, mb: 0.75 },
          '& p': { my: 1.5 },
          '& li': { mb: 0.75 },
          '& ul, & ol': { pl: 3 },
        }}>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
            table: ({ children }) => <Box sx={{ overflowX: 'auto' }}><table>{children}</table></Box>,
            a: ({ href, children }) => {
              if (!href) return <>{children}</>;
              return href.startsWith('/') ? (
                <Link component={RouterLink} to={href} sx={{ color: '#ff8486' }}>{children}</Link>
              ) : (
                <Link href={href} sx={{ color: '#ff8486' }}>{children}</Link>
              );
            },
          }}>
            {articleMarkdown(article)}
          </ReactMarkdown>
        </Box>
        <Box sx={{ mt: 5, p: { xs: 2.5, md: 4 }, bgcolor: '#171111', borderLeft: '3px solid #DF2026' }}>
          <Button
            component={InquiryInfoLink}
            href={pillar.href}
            variant="contained"
            sx={{ bgcolor: '#b51b20', color: '#fff', '&:hover': { bgcolor: '#8f1419' }, whiteSpace: 'normal' }}
          >
            {pillar.label}
          </Button>
        </Box>
        {related.length > 0 && <Box component="section" sx={{ mt: 5 }} aria-labelledby="related-articles">
          <Typography id="related-articles" variant="h5" component="h2">Artikel terkait</Typography>
          <Stack component="ul" spacing={1} sx={{ pl: 2.5, color: '#ff8486' }}>
            {related.map(item => (
              <li key={item.articleId}>
                <Link component={RouterLink} to={articlePath(item)} sx={{ color: '#ff8486' }}>{item.title}</Link>
              </li>
            ))}
          </Stack>
        </Box>}
      </Container>
    </Box>
  );
}
