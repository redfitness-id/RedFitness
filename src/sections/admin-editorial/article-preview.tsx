import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { pillars } from 'src/content/articles/graph.mjs';
import { isEditorialImage } from 'src/content/articles/editorial-draft.mjs';
import { type Draft } from './editorial-data';

type Props = { draft: Draft; author?: string; onClose: () => void };

export default function ArticlePreview({ draft, author, onClose }: Props) {
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="md" aria-labelledby="article-preview-title">
      <DialogTitle id="article-preview-title">Draft preview</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="h3" component="h2">{draft.title || 'Untitled article'}</Typography>
          {draft.description && <Typography>{draft.description}</Typography>}
          {author && <Typography variant="body2" color="text.secondary">{author}</Typography>}
          {isEditorialImage(draft.image) && <Box component="figure" sx={{ m: 0 }}>
            <Box component="img" src={draft.image} alt={draft.imageAlt ?? ''} sx={{ width: '100%', maxHeight: 300, objectFit: 'cover' }} />
            {draft.imageCaption && <Typography variant="caption" component="figcaption">{draft.imageCaption}</Typography>}
          </Box>}
          {draft.directAnswer && <Typography sx={{ borderLeft: 3, borderColor: 'primary.main', pl: 2 }}>{draft.directAnswer}</Typography>}
          <Box sx={{ overflowX: 'auto', '& img': { maxWidth: '100%' }, '& table': { borderCollapse: 'collapse' },
            '& td, & th': { border: '1px solid', borderColor: 'divider', p: 1 } }}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={{ a: ({ children }) => <span>{children}</span> }}>{draft.body}</ReactMarkdown>
          </Box>
          <Typography color="primary">{pillars[draft.pillarPage]?.label}</Typography>
        </Stack>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close preview</Button></DialogActions>
    </Dialog>
  );
}
