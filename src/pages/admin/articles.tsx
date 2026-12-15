import { useCallback, useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
  Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Stack, Table, TableBody,
  TableCell, TableContainer, TableHead, TablePagination, TableRow, TextField, Typography,
} from '@mui/material';
import EditorialAccess from 'src/sections/admin-editorial/access';
import ArticlePreview from 'src/sections/admin-editorial/article-preview';
import { rubrics } from 'src/content/articles/index.mjs';
import {
  articleAdmin, editArticle, editorialDate, listEditorialArticles, listEditorialAuthors,
  liveArticles, type AuthorOption, type Row,
} from 'src/sections/admin-editorial/editorial-data';

function ArticleList() {
  const [rows, setRows] = useState<Row[]>([]);
  const [authors, setAuthors] = useState<AuthorOption[]>([]);
  const [failure, setFailure] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [rubric, setRubric] = useState('');
  const [author, setAuthor] = useState('');
  const [sort, setSort] = useState('updated');
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(10);
  const [preview, setPreview] = useState<Row>();

  const load = useCallback(async () => {
    setLoading(true);
    setFailure('');
    try {
      const [items, people] = await Promise.all([listEditorialArticles(), listEditorialAuthors()]);
      setRows(items);
      setAuthors(people);
    } catch (error) { setFailure((error as Error).message || 'Could not load the editorial catalog.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const authorNames = new Map(authors.map(item => [item.author_id, item.document.name]));
  const matches = rows.filter(row => {
    const live = liveArticles.has(row.article_id);
    const statusMatch = !status || (status === 'published' && live) || (status === 'unpublished' && !live) || status === row.status;
    return statusMatch && (!rubric || rubric === row.document.rubric) && (!author || author === row.document.authorId)
      && `${row.document.title} ${row.article_id}`.toLowerCase().includes(search.trim().toLowerCase());
  }).sort((a, b) => {
    if (sort === 'title') return a.document.title.localeCompare(b.document.title);
    const date = (row: Row) => sort === 'published' ? liveArticles.get(row.article_id)?.datePublished
      : row.document.editorialUpdatedAt ?? liveArticles.get(row.article_id)?.dateModified;
    return (date(b) ?? '').localeCompare(date(a) ?? '') || a.article_id.localeCompare(b.article_id);
  });

  const filter = (set: (value: string) => void) => (value: string) => { set(value); setPage(0); };
  return (
    <Stack spacing={2.5}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" gap={2}>
        <Box><Typography variant="h4">Articles</Typography><Typography color="text.secondary">Manage the public catalog and its editorial drafts.</Typography></Box>
        <Button variant="contained" component={RouterLink} to={`${articleAdmin}/new`} sx={{ flexShrink: 0 }}>New article</Button>
      </Stack>
      {failure && <Alert severity="error" action={<Button onClick={() => void load()}>Retry</Button>}>{failure}</Alert>}
      <Paper sx={{ p: 2 }}>
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', lg: '2fr repeat(4, minmax(120px, 1fr))' } }}>
          <TextField size="small" label="Search articles" value={search} onChange={event => filter(setSearch)(event.target.value)} sx={{ gridColumn: { xs: '1 / -1', lg: 'auto' } }} />
          <TextField size="small" select label="Status" value={status} onChange={event => filter(setStatus)(event.target.value)}>
            {[['', 'All statuses'], ['published', 'Public: Published'], ['unpublished', 'Public: Unpublished'], ['draft', 'Editorial: Draft'], ['review', 'Editorial: Review']].map(([value, label]) => <MenuItem value={value} key={value}>{label}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Rubric" value={rubric} onChange={event => filter(setRubric)(event.target.value)}>
            <MenuItem value="">All rubrics</MenuItem>
            {Object.entries(rubrics).map(([key, name]) => <MenuItem key={key} value={key}>{name}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Author" value={author} onChange={event => filter(setAuthor)(event.target.value)}>
            <MenuItem value="">All authors</MenuItem>
            {authors.map(item => <MenuItem key={item.author_id} value={item.author_id}>{item.document.name}</MenuItem>)}
          </TextField>
          <TextField size="small" select label="Sort by" value={sort} onChange={event => filter(setSort)(event.target.value)}>
            <MenuItem value="updated">Latest editorial update</MenuItem><MenuItem value="published">Latest publication</MenuItem><MenuItem value="title">Title A–Z</MenuItem>
          </TextField>
        </Box>
      </Paper>
      {loading ? <CircularProgress aria-label="Loading articles" size={24} /> : <Paper>
        <TableContainer><Table size="small" aria-label="Editorial articles">
          <TableHead><TableRow>{['Title', 'Article ID', 'Rubric', 'Author', 'Public', 'Editorial', 'Last update', 'Published', 'Actions'].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
          <TableBody>
            {!matches.length && <TableRow><TableCell colSpan={9}>No articles match these filters.</TableCell></TableRow>}
            {matches.slice(page * perPage, (page + 1) * perPage).map(row => {
              const live = liveArticles.get(row.article_id);
              return <TableRow key={row.article_id} hover>
                <TableCell sx={{ minWidth: 175 }}><Button component={RouterLink} to={editArticle(row.article_id)} sx={{ textAlign: 'left', p: 0 }}>{row.document.title || 'Untitled article'}</Button></TableCell>
                <TableCell>{row.article_id}</TableCell><TableCell>{rubrics[row.document.rubric]}</TableCell>
                <TableCell>{authorNames.get(row.document.authorId) ?? row.document.authorId}</TableCell>
                <TableCell><Chip size="small" color={live ? 'success' : 'default'} variant="outlined" label={live ? 'Published' : 'Unpublished'} /></TableCell>
                <TableCell><Chip size="small" color={row.status === 'review' ? 'warning' : 'default'} variant="outlined" label={row.status === 'review' ? 'Review' : 'Draft'} /></TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{editorialDate(row.document.editorialUpdatedAt ?? live?.dateModified)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{editorialDate(live?.datePublished)}</TableCell>
                <TableCell><Stack direction="row" spacing={0.25}>
                  <Button size="small" component={RouterLink} to={editArticle(row.article_id)} aria-label={`Edit ${row.article_id}`}>Edit</Button>
                  <Button size="small" onClick={() => setPreview(row)} aria-label={`Preview ${row.article_id}`}>Preview</Button>
                  <Button size="small" component={RouterLink} to={`${articleAdmin}/new?duplicate=${row.article_id}`} aria-label={`Duplicate ${row.article_id}`}>Duplicate</Button>
                </Stack></TableCell>
              </TableRow>;
            })}
          </TableBody>
        </Table></TableContainer>
        <TablePagination component="div" count={matches.length} page={page} rowsPerPage={perPage}
          rowsPerPageOptions={[10, 25, 50]} onPageChange={(_, next) => setPage(next)}
          onRowsPerPageChange={event => { setPerPage(Number(event.target.value)); setPage(0); }} />
      </Paper>}
      {preview && <ArticlePreview draft={preview.document} author={authorNames.get(preview.document.authorId)} onClose={() => setPreview(undefined)} />}
    </Stack>
  );
}

export default function AdminArticlesPage() {
  return <EditorialAccess><ArticleList /></EditorialAccess>;
}
