import { useSyncExternalStore } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';

import { articlePath, getArticle } from 'src/content/articles/index.mjs';

import { catalogReady, subscribeToCatalog } from 'src/content/articles/runtime-catalog';

import { commercialGuides } from 'src/content/articles/graph.mjs';

export default function ArticlePromo({ page }: { page: keyof typeof commercialGuides }) {
  useSyncExternalStore(subscribeToCatalog, catalogReady);
  const id = commercialGuides[page];
  const article = getArticle(id);
  if (!article) return null;

  return (
    <Box component="section" lang="id" sx={{ bgcolor: '#080808', color: '#fff', py: { xs: 4, md: 6 } }}>
      <Container maxWidth="lg" sx={{ pr: { xs: 8, lg: 3 } }}>
        <Box sx={{ borderLeft: '3px solid #DF2026', pl: 2.5, py: 0.5 }}>
          <Typography component="h2" variant="overline" sx={{ display: 'block', color: '#c9c9c9', mb: 0.5 }}>
            Panduan latihan
          </Typography>
          <Link component={RouterLink} to={articlePath(article)} color="inherit" variant="h6" underline="always">
            {article.title}
          </Link>
        </Box>
      </Container>
    </Box>
  );
}
