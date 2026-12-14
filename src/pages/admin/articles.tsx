import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  Alert, Box, Button, Dialog, DialogContent, DialogTitle, FormControlLabel, MenuItem,
  Paper, Stack, Switch, TextField, Typography,
} from '@mui/material';
import { supabase } from 'src/utils/supabase';
import EditorialAccess from 'src/sections/admin-editorial/access';
import { articlePath, articles, rubrics, rubricSlugs } from 'src/content/articles/index.mjs';
import { pillars } from 'src/content/articles/graph.mjs';
import { editorialInternalLinks, isEditorialImage } from 'src/content/articles/editorial-draft.mjs';
import snapshot from 'src/content/articles/published-snapshot.mjs';

type Article = (typeof articles)[number];
type Draft = Omit<Article, 'articleId' | 'datePublished' | 'dateModified'>;
type Row = { article_id: string; document: Draft; revision: number; status: 'draft' | 'review' };
type Request = {
  id: string; article_id: string; operation: 'publish' | 'unpublish'; base_release: string;
  outcome: 'pending' | 'failed' | 'withdrawn'; feedback: string | null;
};
const activeRelease = snapshot?.id ?? 'repository-v3';

const empty: Draft = {
  title: '', keywordSlug: '', rubric: 'membership', rubricSlug: 'gym-membership',
  primaryKeyword: '', secondaryKeywords: [], description: '', image: '', authorId: 'red-fitness',
  topicCluster: '', searchIntent: 'compare', pillarPage: '/membership', directAnswer: '',
  body: '', internalLinkTargets: [],
};

function Editor() {
  const [rows, setRows] = useState<Row[]>([]);
  const [authors, setAuthors] = useState<{ author_id: string; document: { name: string } }[]>([]);
  const [requests, setRequests] = useState<Request[]>([]);
  const [selected, setSelected] = useState<Row | null>(null);
  const [draft, setDraft] = useState(empty);
  const [search, setSearch] = useState('');
  const [related, setRelated] = useState('');
  const [secondary, setSecondary] = useState('');
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(true);
  const [ready, setReady] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirmation, setConfirmation] = useState<'publish' | 'unpublish' | null>(null);

  const live = articles.find(item => item.articleId === selected?.article_id);
  const locked = Boolean(live || (selected && snapshot?.history[selected.article_id]));
  const release = requests.find(item => item.article_id === selected?.article_id);
  const visible = rows.filter(row => `${row.article_id} ${row.document.title}`.toLowerCase().includes(search.trim().toLowerCase()));

  async function load() {
    const [items, people, history] = await Promise.all([
      supabase.from('editorial_articles').select('article_id,document,revision,status').order('article_id'),
      supabase.from('editorial_authors').select('author_id,document').order('author_id'),
      supabase.from('editorial_release_requests').select('id,article_id,operation,base_release,outcome,feedback').order('created_at', { ascending: false }),
    ]);
    const error = items.error || people.error || history.error;
    if (error) throw error;
    setRows(items.data as Row[]);
    setAuthors(people.data!);
    setRequests(history.data as Request[]);
    setReady(true);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure('');
    setMessage('');
    try { await action(); }
    catch (error) { setFailure((error as Error).message || 'The editorial request failed.'); }
    finally { setBusy(false); }
  }

  useEffect(() => { void run(load); }, []);

  function open(row: Row | null) {
    setSelected(row);
    setDraft(row?.document ?? empty);
    setRelated(row?.document.relatedArticleIds?.join(', ') ?? '');
    setSecondary(row?.document.secondaryKeywords.join(', ') ?? '');
    setFeedback('');
    setDirty(false);
  }

  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [field]: value }));
    setDirty(true);
  }

  function save(status: Row['status']) {
    void run(async () => {
      const split = (value: string) => value.split(',').map(item => item.trim()).filter(Boolean);
      const document = { ...draft, title: draft.title.trim(), keywordSlug: draft.keywordSlug.trim(),
        secondaryKeywords: split(secondary), internalLinkTargets: editorialInternalLinks(draft.body) };
      if (draft.relatedArticleIds !== undefined) document.relatedArticleIds = split(related);
      if (!document.title || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(document.keywordSlug)) {
        throw new Error('Enter a title and a lowercase, hyphenated URL keyword.');
      }
      if (document.image && !isEditorialImage(document.image)) throw new Error('Use a public HTTPS cover URL or repository asset.');
      if (status === 'review' && (!document.description.trim() || !document.body.trim() || !document.image
        || !document.primaryKeyword.trim() || !document.secondaryKeywords.length || !document.topicCluster.trim()
        || !document.directAnswer.trim() || !authors.some(author => author.author_id === document.authorId))) {
        throw new Error('Complete the content, cover, author, direct answer and SEO fields before review.');
      }
      const table = supabase.from('editorial_articles');
      const result = await (selected
        ? table.update({ document, status }).eq('article_id', selected.article_id).eq('revision', selected.revision)
        : table.insert({ document, status })).select('article_id,document,revision,status').maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw new Error('This draft changed in another session. Reload and reopen it.');
      open(result.data as Row);
      await load();
      setMessage(status === 'review' ? 'Saved for review.' : 'Draft saved.');
    });
  }

  function prepare(operation: 'publish' | 'unpublish') {
    if (!selected) return;
    setConfirmation(null);
    void run(async () => {
      const { error } = await supabase.from('editorial_release_requests').insert({
        article_id: selected.article_id, expected_revision: selected.revision, base_release: activeRelease, operation,
      });
      if (error) throw error;
      await load();
      setMessage('Request frozen. Download it for owner review and deployment.');
    });
  }

  function download(request: Request) {
    void run(async () => {
      const { data, error } = await supabase.from('editorial_release_requests')
        .select('id,article_id,operation,base_release,payload,outcome').eq('id', request.id).single();
      if (error) throw error;
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `editorial-${request.id}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }

  function recordOutcome(request: Request, outcome: 'failed' | 'withdrawn') {
    void run(async () => {
      const { error } = await supabase.from('editorial_release_requests')
        .update({ outcome, feedback: feedback.trim() || null }).eq('id', request.id).eq('outcome', 'pending').select('id').single();
      if (error) throw error;
      await load();
      setMessage(outcome === 'failed' ? 'Release failure recorded.' : 'Release request withdrawn.');
    });
  }

  const field = (key: 'title' | 'keywordSlug' | 'description' | 'primaryKeyword' | 'topicCluster' | 'directAnswer' | 'body' | 'image',
    label: string, multiline = false, disabled = false) => (
    <TextField label={label} value={draft[key]} onChange={event => change(key, event.target.value)} fullWidth
      multiline={multiline} minRows={multiline ? (key === 'body' ? 10 : 2) : undefined} disabled={disabled} />
  );

  return (
    <Stack spacing={2.5}>
      <Typography variant="h4">Articles</Typography>
      <Typography color="grey.400">Drafts stay in the admin. Publish and unpublish requests require a reviewed site release.</Typography>
      {failure && <Alert severity="error">{failure}</Alert>}
      {message && <Alert severity="success">{message}</Alert>}
      <Stack direction="row" spacing={2}>
        <TextField label="Search articles" value={search} onChange={event => setSearch(event.target.value)} fullWidth />
        <Button variant="contained" onClick={() => open(null)} disabled={!ready || busy}>New article</Button>
      </Stack>
      {ready && visible.length === 0 && <Typography>No matching drafts.</Typography>}
      {visible.map(row => (
        <Button key={row.article_id} variant={selected?.article_id === row.article_id ? 'contained' : 'outlined'}
          onClick={() => open(row)} disabled={busy} sx={{ justifyContent: 'space-between' }}>
          <span>{row.article_id} · {row.document.title}</span>
          <span>{articles.some(article => article.articleId === row.article_id) ? 'Live · ' : ''}{row.status}</span>
        </Button>
      ))}
      {!ready && <Button onClick={() => void run(load)} disabled={busy}>Reload editorial data</Button>}
      {ready && <Paper sx={{ p: 2.5 }}>
        <Stack spacing={2}>
          <Typography variant="h6">{selected ? `Edit ${selected.article_id}` : 'New article'}</Typography>
          {live && <Typography variant="body2">Live URL: {articlePath(live)}</Typography>}
          {field('title', 'Title')}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField select fullWidth label="Rubric" value={draft.rubric} onChange={event => {
              const rubric = event.target.value as Draft['rubric'];
              setDraft({ ...draft, rubric, rubricSlug: locked ? draft.rubricSlug : rubricSlugs[rubric] });
              setDirty(true);
            }}>
              {Object.entries(rubrics).map(([id, label]) => <MenuItem key={id} value={id}>{label}</MenuItem>)}
            </TextField>
            {field('keywordSlug', 'URL keyword', false, locked)}
          </Stack>
          <TextField select fullWidth label="Author" value={draft.authorId} onChange={event => change('authorId', event.target.value)}>
            {!authors.some(author => author.author_id === draft.authorId) && <MenuItem value={draft.authorId}>{draft.authorId} (not seeded)</MenuItem>}
            {authors.map(author => <MenuItem key={author.author_id} value={author.author_id}>{author.document.name}</MenuItem>)}
          </TextField>
          <TextField select fullWidth label="Actual reviewer (optional)" value={draft.reviewedByAuthorId ?? ''}
            onChange={event => change('reviewedByAuthorId', event.target.value || undefined)}>
            <MenuItem value="">None</MenuItem>
            {authors.filter(author => author.author_id !== draft.authorId).map(author => (
              <MenuItem key={author.author_id} value={author.author_id}>{author.document.name}</MenuItem>
            ))}
          </TextField>
          {field('image', 'Cover image URL or repository asset')}
          {isEditorialImage(draft.image) && <Box component="img" src={draft.image} alt="Cover preview" sx={{ maxWidth: 280, maxHeight: 170, objectFit: 'cover' }} />}
          {field('description', 'SEO description', true)}
          {field('primaryKeyword', 'Primary keyword')}
          <TextField label="Secondary keywords (comma-separated)" value={secondary} onChange={event => { setSecondary(event.target.value); setDirty(true); }} />
          {field('topicCluster', 'Topic cluster')}
          <TextField select label="Search intent" value={draft.searchIntent} onChange={event => change('searchIntent', event.target.value as Draft['searchIntent'])}>
            {['compare', 'prepare', 'plan'].map(intent => <MenuItem key={intent} value={intent}>{intent}</MenuItem>)}
          </TextField>
          <TextField select label="Commercial CTA" value={draft.pillarPage} onChange={event => change('pillarPage', event.target.value as Draft['pillarPage'])}>
            {Object.entries(pillars).map(([href, item]) => <MenuItem key={href} value={href}>{item.label}</MenuItem>)}
          </TextField>
          {field('directAnswer', 'Direct answer', true)}
          {field('body', 'Article body (Markdown)', true)}
          <Typography variant="body2">Use Markdown links such as [related guide](/articles/a0001). Linked article IDs resolve to their canonical URLs in the release.</Typography>
          <FormControlLabel label="Set related articles manually" control={
            <Switch checked={draft.relatedArticleIds !== undefined} onChange={event => change('relatedArticleIds', event.target.checked ? [] : undefined)} />
          } />
          {draft.relatedArticleIds !== undefined && <TextField label="Related article IDs (comma-separated)" value={related}
            onChange={event => { setRelated(event.target.value); setDirty(true); }} />}
          <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
            <Button disabled={busy} variant="outlined" onClick={() => setPreview(true)}>Preview draft</Button>
            <Button disabled={busy} onClick={() => save('draft')}>Save draft</Button>
            <Button disabled={busy} variant="contained" onClick={() => save('review')}>Save for review</Button>
            <Button disabled={busy || dirty || selected?.status !== 'review'} onClick={() => setConfirmation('publish')}>Prepare publish</Button>
            <Button disabled={busy || dirty || !selected || !live} onClick={() => setConfirmation('unpublish')}>Prepare unpublish</Button>
          </Stack>
          {release && (
            <Stack spacing={1}>
              <Typography variant="subtitle2">{release.operation} request · {
                release.id === activeRelease ? 'Deployed on this site build' :
                  release.outcome !== 'pending' ? release.outcome :
                    release.base_release !== activeRelease ? 'Stale snapshot' : 'Pending owner release'
              }</Typography>
              {release.feedback && <Alert severity="warning">{release.feedback}</Alert>}
              {release.outcome === 'pending' && release.base_release === activeRelease && <Stack spacing={1}>
                <Button disabled={busy} onClick={() => download(release)}>Download frozen request</Button>
                <TextField label="Deployment failure details" value={feedback} onChange={event => setFeedback(event.target.value)} />
                <Stack direction="row" spacing={1}>
                  <Button disabled={busy || !feedback.trim()} onClick={() => recordOutcome(release, 'failed')}>Record failure</Button>
                  <Button disabled={busy} onClick={() => recordOutcome(release, 'withdrawn')}>Withdraw request</Button>
                </Stack>
              </Stack>}
            </Stack>
          )}
        </Stack>
      </Paper>}
      <Dialog open={preview} onClose={() => setPreview(false)} fullWidth maxWidth="md" aria-labelledby="article-preview-title">
        <DialogTitle id="article-preview-title">Draft preview</DialogTitle>
        <DialogContent>
          <Typography variant="h3" component="h2">{draft.title}</Typography>
          <Typography>{draft.description}</Typography>
          <Typography variant="body2">{authors.find(author => author.author_id === draft.authorId)?.document.name}</Typography>
          {isEditorialImage(draft.image) && <Box component="img" src={draft.image} alt="" sx={{ width: '100%', maxHeight: 260, objectFit: 'cover' }} />}
          <Typography sx={{ my: 2 }}>{draft.directAnswer}</Typography>
          <ReactMarkdown components={{ a: ({ children }) => <span>{children}</span>, img: () => null }}>{draft.body}</ReactMarkdown>
          <Typography color="primary">{pillars[draft.pillarPage]?.label}</Typography>
          <Button onClick={() => setPreview(false)}>Close preview</Button>
        </DialogContent>
      </Dialog>
      <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation(null)}>
        <DialogTitle>Prepare {confirmation} request</DialogTitle>
        <DialogContent>
          <Typography>This freezes the selected revision. The live site changes after the reviewed Vercel release.</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
            <Button onClick={() => setConfirmation(null)}>Cancel</Button>
            <Button variant="contained" onClick={() => confirmation && prepare(confirmation)}>Prepare request</Button>
          </Stack>
        </DialogContent>
      </Dialog>
    </Stack>
  );
}

export default function AdminArticlesPage() {
  return <EditorialAccess><Editor /></EditorialAccess>;
}
