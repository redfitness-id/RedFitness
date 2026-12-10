import { Link as RouterLink, useParams } from 'react-router-dom';
import Box from '@mui/material/Box';
import Container from '@mui/material/Container';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getAuthor } from 'src/content/articles/authors.mjs';
import { articlesByAuthor } from 'src/content/articles/graph.mjs';
import { articlePath } from 'src/content/articles/index.mjs';

export default function AuthorPage() {
  const { slug } = useParams();
  const author = getAuthor(slug ?? '');

  return (
    <Box sx={{ bgcolor: '#080808', color: '#fff' }}>
      <Container maxWidth="md" sx={{ py: { xs: 5, md: 9 }, pr: { xs: 8, lg: 3 } }}>
        <Link to="/articles" component={RouterLink} color="inherit">← Semua artikel</Link>
        {author ? (
          <>
            {author.image && <Box component="img" src={author.image} alt="" sx={{ display: 'block', width: 170, maxWidth: 1, mt: 4 }} />}
            <Typography variant="h1" sx={{ mt: 3, fontSize: { xs: '2.3rem', md: '3.5rem' } }}>{author.name}</Typography>
            <Typography variant="overline" sx={{ color: '#ff8486' }}>{author.role}</Typography>
            <Typography sx={{ mt: 1.5, maxWidth: 650 }}>{author.biography}</Typography>
            <Typography component="h2" variant="h5" sx={{ mt: 5 }}>Artikel oleh {author.name}</Typography>
            <Stack component="ul" spacing={1.5} sx={{ pl: 2.5 }}>
              {articlesByAuthor(author).map(article => (
                <li key={article.slug}>
                  <Link component={RouterLink} to={articlePath(article.slug)} sx={{ color: '#ff8486' }}>{article.title}</Link>
                </li>
              ))}
            </Stack>
          </>
        ) : (
          <Typography component="h1" variant="h2" sx={{ mt: 3 }}>Penulis tidak ditemukan</Typography>
        )}
      </Container>
    </Box>
  );
}
