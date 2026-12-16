import { directPublishing } from 'src/contexts/admin-auth-context';
import { useEffect, useState } from 'react';
import {
  Alert, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper, Stack,
  Table, TableHead, TableBody, TableRow, TableCell, TableContainer, TextField, Typography,
} from '@mui/material';
import { supabase } from 'src/utils/supabase';
import EditorialAccess from 'src/sections/admin-editorial/access';
import { articles, articlePath } from 'src/content/articles/index.mjs';
import { authorPath, authors as publicAuthors } from 'src/content/articles/authors.mjs';
import { isEditorialImage } from 'src/content/articles/editorial-draft.mjs';

import { listEditorialArticles, type Row as ArticleRow } from 'src/sections/admin-editorial/editorial-data';
import { allowEditorialNavigation, useUnsavedEditorial } from 'src/sections/admin-editorial/unsaved';

type Author = (typeof publicAuthors)[string];
type Row = { author_id: string; revision: number; document: Author };
const empty: Author = { slug: '', name: '', type: 'Person', role: '', biography: '', image: '' };

function AuthorEditor() {
  const [rows, setRows] = useState<Row[]>([]);
  const [assigned, setAssigned] = useState<ArticleRow[]>([]);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  useUnsavedEditorial(dirty);
  const [selected, setSelected] = useState<Row | null>(null);
  const [draft, setDraft] = useState(empty);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);

  async function load() {
    const [{ data, error }, articleRows] = await Promise.all([
      supabase.from('editorial_authors').select('author_id,document,revision').order('author_id'),
      listEditorialArticles(),
    ]);
    setAssigned(articleRows);
    if (error) throw error;
    setRows(data as Row[]);
    setReady(true);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure('');
    setMessage('');
    try { await action(); }
    catch (error) { setFailure((error as Error).message || 'The author request failed.'); }
    finally { setBusy(false); }
  }

  useEffect(() => { void run(load); }, []);

  function open(row: Row | null) {
    setSelected(row);
    setDraft(row ? { ...row.document, slug: row.author_id } : empty);
    setDirty(false);
  }

  async function save() {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)
      || !draft.name.trim() || !draft.role.trim() || !draft.biography.trim()) {
      throw new Error('Enter a lowercase profile slug, name, role, and biography.');
    }
    if (draft.image && !isEditorialImage(draft.image)) throw new Error('Use a public HTTPS image URL or repository asset.');
    const table = supabase.from('editorial_authors');
    const result = await (selected
      ? table.update({ document: draft }).eq('author_id', selected.author_id).eq('revision', selected.revision)
      : table.insert({ author_id: draft.slug, document: draft })).select('author_id,document,revision').maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new Error('This profile changed in another session. Reload and reopen it.');
    open(result.data as Row);
    await load();
    setMessage('Author saved. The profile is included when a linked article is published.');
  }

  const fields = { slug: 'Profile slug', name: 'Display name', role: 'Editorial role', biography: 'Biography', image: 'Profile image URL' } as const;
  const linked = articles.filter(article => article.authorId === selected?.author_id);

  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Authors</Typography>
      {failure && <Alert severity="error">{failure}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}
      <Button disabled={busy || !ready} variant="contained" sx={{ alignSelf: 'flex-start' }}
        onClick={() => { if (allowEditorialNavigation()) open(null); }}>New author</Button>
      {ready && <TableContainer component={Paper}><Table size="small" aria-label="Editorial authors">
        <TableHead><TableRow>{['Author', 'Identity', 'Role', 'Assigned articles', 'Actions'].map(label => <TableCell key={label}>{label}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map(row => <TableRow key={row.author_id} selected={selected?.author_id === row.author_id}>
          <TableCell><Stack direction="row" spacing={1} alignItems="center">
            <Avatar src={row.document.image && isEditorialImage(row.document.image) ? row.document.image : undefined} sx={{ width: 30, height: 30 }}>{row.document.name.slice(0, 1)}</Avatar>
            <Button disabled={busy} onClick={() => { if (allowEditorialNavigation()) open(row); }}>{row.document.name}</Button>
          </Stack></TableCell>
          <TableCell>{row.document.type}</TableCell><TableCell>{row.document.role}</TableCell>
          <TableCell>{assigned.filter(article => article.document.authorId === row.author_id).length}</TableCell>
          <TableCell><Button disabled={busy} onClick={() => { if (allowEditorialNavigation()) open(row); }}>Edit</Button>
            {publicAuthors[row.author_id] && <Button component="a" href={authorPath(row.author_id)} target="_blank" rel="noopener noreferrer">Public profile</Button>}</TableCell>
        </TableRow>)}</TableBody>
      </Table></TableContainer>}
      {!ready && <Button disabled={busy} onClick={() => void run(load)}>Reload author data</Button>}
      {ready && <Paper sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Typography variant="h6">{selected ? `Edit ${selected.author_id}` : 'New author'}</Typography>
          <TextField select label="Identity type" value={draft.type} disabled={selected?.author_id === 'red-fitness'}
            onChange={event => { setDraft({ ...draft, type: event.target.value as Author['type'] }); setDirty(true); }}>
            <MenuItem value="Person">Person</MenuItem>
            <MenuItem value="Organization">Organization</MenuItem>
          </TextField>
          {(Object.keys(fields) as (keyof typeof fields)[]).map(key => (
            <TextField key={key} label={fields[key]} value={draft[key] ?? ''} disabled={key === 'slug' && Boolean(selected)}
              multiline={key === 'biography'} minRows={key === 'biography' ? 3 : undefined}
              onChange={event => { setDraft({ ...draft, [key]: event.target.value }); setDirty(true); }} />
          ))}
          {draft.image && isEditorialImage(draft.image) && <Box component="img" src={draft.image} alt="Profile preview" sx={{ maxWidth: 180, maxHeight: 140 }} />}
          {linked.length > 0 && <Box><Typography variant="subtitle2">Live articles</Typography>
            {linked.map(article => <Typography key={article.articleId}><a href={articlePath(article)}>{article.title}</a></Typography>)}
          </Box>}
          <Stack direction="row" spacing={1}>
            <Button variant="contained" disabled={busy} onClick={() => void run(save)}>Save author</Button>
            <Button variant="outlined" onClick={() => setPreview(true)}>Preview profile</Button>
          </Stack>
        </Stack>
      </Paper>}
      <Dialog open={preview} onClose={() => setPreview(false)} fullWidth maxWidth="sm">
        <DialogTitle>Author profile preview</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {draft.image && isEditorialImage(draft.image) && <Box component="img" src={draft.image} alt="" sx={{ maxWidth: 160, maxHeight: 120 }} />}
            <Typography variant="h4">{draft.name || 'Unnamed author'}</Typography>
            <Typography color="primary">{draft.role}</Typography><Typography>{draft.biography}</Typography>
            {linked.map(article => <Typography key={article.articleId}>{article.title}</Typography>)}
          </Stack>
        </DialogContent>
        <DialogActions><Button onClick={() => setPreview(false)}>Close preview</Button></DialogActions>
      </Dialog>
    </Stack>
  );
}

function EditorialPermissions() {
  const [userId, setUserId] = useState('');
  const [role, setRole] = useState('publisher');
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function assign() {
    setBusy(true);
    try {
      const { error } = await supabase.rpc('editorial_assign', {
        p_user: userId.trim(), p_role: role === 'none' ? null : role,
      });
      setResult(error ? { success: false, message: 'Could not save access. Confirm the existing user ID.' }
        : { success: true, message: 'Editorial access saved. The user can sign in again to refresh access.' });
    } catch {
      setResult({ success: false, message: 'Could not reach the permissions service. Retry shortly.' });
    } finally {
      setBusy(false);
    }
  }

  return <Paper sx={{ p: 2, mt: 3 }}><Stack spacing={2}>
    <Typography variant="h6">Editorial permissions</Typography>
    <TextField label="Existing Supabase user ID" value={userId} onChange={event => setUserId(event.target.value)} />
    <TextField select label="Editorial access" value={role} onChange={event => setRole(event.target.value)}>
      <MenuItem value="editor">Editor</MenuItem>
      <MenuItem value="publisher">Publisher</MenuItem>
      <MenuItem value="none">Remove editorial access</MenuItem>
    </TextField>
    <Button variant="outlined" disabled={busy || !/^[0-9a-f-]{36}$/i.test(userId.trim())} onClick={assign}>Save access</Button>
    {result && <Alert severity={result.success ? 'success' : 'error'}>{result.message}</Alert>}
  </Stack></Paper>;
}

export default function AdminAuthorsPage() {
  return <EditorialAccess adminOnly><AuthorEditor />{directPublishing && <EditorialPermissions />}</EditorialAccess>;
}
