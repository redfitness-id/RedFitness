import { useMemo, useSyncExternalStore } from 'react';
import { Alert, Box, Stack, Typography } from '@mui/material';
import { authors as publicAuthors } from 'src/content/articles/authors.mjs';
import { articles } from 'src/content/articles/index.mjs';
import { catalogReady, subscribeToCatalog } from 'src/content/articles/runtime-catalog';
import { editorialQuality } from './editorial-quality.mjs';
import type { AuthorOption, Draft } from './editorial-data';

export default function QualityReview({ draft, id, authors }: {
  draft: Draft;
  id?: string;
  authors: AuthorOption[];
}) {
  const ready = useSyncExternalStore(subscribeToCatalog, catalogReady);
  const notices = useMemo(() => {
    try {
      return editorialQuality(draft, {
        articleId: id,
        published: ready ? { articles, authors: publicAuthors } : undefined,
        authorIds: authors.map(author => author.author_id),
      });
    } catch {
      return null;
    }
  }, [draft, id, authors, ready]);

  return (
    <Stack spacing={1}>
      <Typography variant="body2" color="text.secondary">
        Suggestions only. Review sources and reader intent before publishing.
      </Typography>
      {!ready && <Alert severity="info">Published catalog unavailable. Keyword comparisons and article and author link checks are paused.</Alert>}
      {notices === null ? (
        <Alert severity="info">The advisory check could not read the draft. You can still save and review it.</Alert>
      ) : notices.length ? (
        <Box component="ul" sx={{ m: 0, pl: 3, overflowWrap: 'anywhere' }}>
          {notices.map((notice) => <Typography component="li" variant="body2" key={notice}>{notice}</Typography>)}
        </Box>
      ) : (
        <Typography variant="body2">No suggestions from these checks. Verify claims and destinations before release.</Typography>
      )}
    </Stack>
  );
}
