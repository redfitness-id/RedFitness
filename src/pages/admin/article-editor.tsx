import { directPublishing, runtimePublishing, useAdminAuth } from 'src/contexts/admin-auth-context';
import { useEffect, useState, type ReactNode } from 'react';
import { Link as RouterLink, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  Accordion, AccordionDetails, AccordionSummary, Alert, Autocomplete, Box, Button, Chip,
  CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  MenuItem, Paper, Stack, Switch, TextField, Typography,
} from '@mui/material';
import Iconify from 'src/components/iconify';
import { supabase } from 'src/utils/supabase';
import EditorialAccess from 'src/sections/admin-editorial/access';
import RichEditor from 'src/sections/admin-editorial/rich-editor';
import ArticlePreview from 'src/sections/admin-editorial/article-preview';
import { useUnsavedArticleHistory, useUnsavedEditorial } from 'src/sections/admin-editorial/unsaved';
import {
  activeRelease, articleAdmin, editArticle, editorialDate, emptyDraft, getEditorialArticle, getRuntimePublication,
  listEditorialAuthors, liveArticles, type AuthorOption, type Draft, type Request, type Row, type RuntimePublication,
} from 'src/sections/admin-editorial/editorial-data';
import { articlePath, articles, rubrics, rubricSlugs } from 'src/content/articles/index.mjs';
import { pillars, relatedArticleIds } from 'src/content/articles/graph.mjs';
import { editorialInternalLinks, editorialKeywordSlug, isEditorialImage } from 'src/content/articles/editorial-draft.mjs';
import { SITE_ORIGIN } from 'src/seo/routes.mjs';
import snapshot from 'src/content/articles/published-snapshot.mjs';

function Section({ title, children, expanded = false }: { title: string; children: ReactNode; expanded?: boolean }) {
  return <Accordion disableGutters defaultExpanded={expanded} elevation={0} sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, '&:before': { display: 'none' } }}>
    <AccordionSummary expandIcon={<Iconify icon="solar:alt-arrow-down-linear" width={18} />}><Typography variant="subtitle2">{title}</Typography></AccordionSummary>
    <AccordionDetails><Stack spacing={2}>{children}</Stack></AccordionDetails>
  </Accordion>;
}

async function latestRequest(id: string) {
  const { data, error } = await supabase.from('editorial_release_requests')
    .select('id,article_id,operation,base_release,outcome,feedback' +
      (directPublishing ? ',automation_state,expected_revision,deployed_sha' : '')).eq('article_id', id).order('created_at', { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return data as Request | null;
}

function ArticleEditor({ id, copy }: { id?: string; copy?: string }) {
  const navigate = useNavigate();
  const { editorialRole } = useAdminAuth();
  const location = useLocation();
  const [row, setRow] = useState<Row | null>(null);
  const [initialBody, setInitialBody] = useState('');
  const [draft, setDraft] = useState(emptyDraft);
  const [authorOptions, setAuthors] = useState<AuthorOption[]>([]);
  const [release, setRelease] = useState<Request | null>(null);
  const [publication, setPublication] = useState<RuntimePublication | null>(null);
  const [secondary, setSecondary] = useState('');
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState<string>(location.state?.message ?? '');
  const [failure, setFailure] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [confirmation, setConfirmation] = useState<'publish' | 'unpublish' | { cancel: Request } | null>(null);
  const cancelling = confirmation !== null && typeof confirmation === 'object';
  useUnsavedEditorial(dirty);
  useUnsavedArticleHistory(dirty);

  useEffect(() => {
    let current = true;
    async function load() {
      try {
        const sourceId = id || copy;
        const [source, people, request, publicStatus] = await Promise.all([
          sourceId ? getEditorialArticle(sourceId) : null, listEditorialAuthors(), id && !runtimePublishing ? latestRequest(id) : null,
          id && runtimePublishing ? getRuntimePublication(id) : null,
        ]);
        if (!current) return;
        const input = source?.document ?? emptyDraft;
        const duplicate: Draft = {
          ...input, title: `Copy of ${input.title}`, keywordSlug: `${input.keywordSlug}-copy`,
          rubricSlug: rubricSlugs[input.rubric], reviewedByAuthorId: undefined, editorialUpdatedAt: undefined,
        };
        setRow(id ? source : null);
        setDraft(copy ? duplicate : input);
        setInitialBody(input.body);
        setSecondary(input.secondaryKeywords.join(', '));
        setAuthors(people);
        setRelease(request);
        setPublication(publicStatus);
        setDirty(Boolean(copy));
      } catch (error) { if (current) setFailure((error as Error).message || 'Could not load this article.'); }
      finally { if (current) setLoading(false); }
    }
    void load();
    return () => { current = false; };
  }, [id, copy]);

  useEffect(() => {
    if (!directPublishing || runtimePublishing || !id) return undefined;
    const refresh = window.setInterval(() => {
      void latestRequest(id).then(setRelease).catch(() => {});
    }, 5000);
    return () => window.clearInterval(refresh);
  }, [id]);

  const confirmed = release?.automation_state === 'deployed';
  const live = runtimePublishing ? (publication?.published ? publication.identity : undefined)
    : id && !(confirmed && release.operation === 'unpublish') ? liveArticles.get(id) : undefined;
  const isPublished = runtimePublishing ? Boolean(publication?.published)
    : Boolean(live || (confirmed && release.operation === 'publish'));
  const canPublish = editorialRole === 'publisher' || editorialRole === 'admin';
  const publishing = release?.automation_state === 'running';
  const queued = release?.automation_state === 'queued';
  const publishLabel = isPublished ? 'Publish update' : 'Publish article';
  const history = id ? snapshot?.history[id] : undefined;
  const publishedIdentity = runtimePublishing ? publication?.identity
    : (id ? liveArticles.get(id) : undefined) ?? history;
  const locked = Boolean(publishedIdentity);
  const keywordSlug = publishedIdentity?.keywordSlug ?? editorialKeywordSlug(draft.title, draft.keywordSlug);
  const validKeywordSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(keywordSlug);
  const canonical = id ? SITE_ORIGIN + articlePath({ articleId: id, rubricSlug: publishedIdentity?.rubricSlug ?? draft.rubricSlug,
    keywordSlug }) : '';
  const authorName = authorOptions.find(author => author.author_id === draft.authorId)?.document.name;
  const candidates = articles.filter(article => article.articleId !== id);
  const automatic = relatedArticleIds({ ...draft, articleId: id ?? '', relatedArticleIds: undefined,
    internalLinkTargets: editorialInternalLinks(draft.body) });
  const selectedRelated = (draft.relatedArticleIds ?? []).map(articleId =>
    candidates.find(item => item.articleId === articleId) ?? { articleId, title: `${articleId} (unavailable)` });

  function change<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [field]: value }));
    setDirty(true);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailure('');
    setMessage('');
    try { await action(); }
    catch (error) { setFailure((error as Error).message || 'The editorial request failed.'); }
    finally { setBusy(false); }
  }

  const checks = [
    ['Title and URL keyword', Boolean(draft.title.trim() && validKeywordSlug)],
    ['Meta description', Boolean(draft.description.trim())],
    ['Primary and secondary keywords', Boolean(draft.primaryKeyword.trim() && secondary.split(',').some(word => word.trim()))],
    ['Topic cluster and search intent', Boolean(draft.topicCluster.trim())],
    ['Body and direct answer', Boolean(draft.body.trim() && draft.directAnswer.trim())],
    ['Author and cover', Boolean(authorName && isEditorialImage(draft.image))],
  ] as const;

  function save(status: Row['status']) {
    void run(async () => {
      const document = { ...draft, title: draft.title.trim(), keywordSlug,
        rubricSlug: publishedIdentity?.rubricSlug ?? draft.rubricSlug,
        seoTitle: draft.seoTitle?.trim(), editorialUpdatedAt: new Date().toISOString(),
        secondaryKeywords: secondary.split(',').map(value => value.trim()).filter(Boolean),
        internalLinkTargets: editorialInternalLinks(draft.body) };
      if (!document.title) throw new Error('Enter an article title.');
      if (!validKeywordSlug) throw new Error('Use only lowercase letters, numbers, and single hyphens in the URL keyword.');
      if (document.image && (!isEditorialImage(document.image) || coverError)) throw new Error('Use a valid public HTTPS cover or repository image.');
      if (status === 'review' && checks.some(([, complete]) => !complete)) throw new Error('Complete the items in the SEO and editorial checklist before review.');
      const table = supabase.from('editorial_articles');
      const result = await (row
        ? table.update({ document, status }).eq('article_id', row.article_id).eq('revision', row.revision)
        : table.insert({ document, status })).select('article_id,document,revision,status').maybeSingle();
      if (result.error) throw result.error;
      if (!result.data) throw new Error('This draft changed in another session. Reload and reopen it.');
      const saved = result.data as Row;
      const notice = status === 'review' ? 'Saved for review.' : 'Draft saved.';
      setDirty(false);
      if (!id) navigate(editArticle(saved.article_id), { replace: true, state: { message: notice } });
      else { setRow(saved); setDraft(saved.document); setMessage(notice); }
    });
  }

  function prepare(operation: 'publish' | 'unpublish') {
    if (!row) return;
    setConfirmation(null);
    void run(async () => {
      if (runtimePublishing) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) throw new Error('Sign in before publishing.');
        const response = await fetch('/api/editorial', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: JSON.stringify({ articleId: row.article_id, revision: row.revision, operation }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message);
        window.location.reload();
        return;
      }
      if (directPublishing) {
        const { error } = await supabase.functions.invoke('editorial-publish', { body: {
          action: 'start', articleId: row.article_id, operation, revision: row.revision, base: activeRelease,
        } });
        setRelease(await latestRequest(row.article_id));
        if (error) {
          const detail = await error.context?.json?.().catch(() => null);
          throw new Error(detail?.message ?? 'Could not start publishing. Refresh and try again.');
        }
        setMessage('Release submitted. Public status updates after production verification.');
        return;
      }
      const { error } = await supabase.from('editorial_release_requests').insert({
        article_id: row.article_id, expected_revision: row.revision, base_release: activeRelease, operation,
      });
      if (error) throw error;
      setRelease(await latestRequest(row.article_id));
      setMessage('Request frozen. Download it for owner review and deployment.');
    });
  }

  function cancelQueued(request: Request) {
    setConfirmation(null);
    void run(async () => {
      const { data, error } = await supabase.rpc('editorial_cancel_queued', { p_id: request.id });
      if (error) throw error;
      setRelease(await latestRequest(request.article_id));
      if (!data) throw new Error('This release is no longer queued and could not be cancelled.');
      setMessage('Queued release cancelled.');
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
      setRelease(await latestRequest(request.article_id));
      setMessage(outcome === 'failed' ? 'Release failure recorded.' : 'Release request withdrawn.');
    });
  }

  const field = (key: 'title' | 'description' | 'primaryKeyword' | 'topicCluster' | 'directAnswer' | 'image' | 'seoTitle' | 'imageAlt' | 'imageCaption',
    label: string, options: { rows?: number; disabled?: boolean; max?: number } = {}) => (
    <TextField label={label} value={draft[key] ?? ''} onChange={event => {
      if (key === 'image') setCoverError(false);
      change(key, event.target.value);
    }} fullWidth multiline={Boolean(options.rows)} minRows={options.rows} disabled={options.disabled}
      inputProps={options.max ? { maxLength: options.max } : undefined} />
  );

  if (loading) return <CircularProgress aria-label="Loading article" />;
  if ((id && !row) || (copy && failure && !dirty && !draft.title)) {
    return <Stack spacing={2}><Button component={RouterLink} to={articleAdmin}>Back to articles</Button><Alert severity="error">{failure || 'Article not found.'}</Alert></Stack>;
  }

  return <Stack spacing={2.5}>
    <Box>
      <Button component={RouterLink} to={articleAdmin} startIcon={<Iconify icon="solar:arrow-left-linear" />}>Articles</Button>
      <Typography variant="h4">{id ? `Edit ${id}` : copy ? 'Duplicate article' : 'New article'}</Typography>
    </Box>
    {failure && <Alert severity="error">{failure}</Alert>}
    {message && <Alert severity="success">{message}</Alert>}
    <Box sx={{ display: 'grid', gap: 2.5, gridTemplateColumns: { xs: 'minmax(0,1fr)', lg: 'minmax(0,1fr) minmax(270px, 340px)' }, alignItems: 'start' }}>
      <Paper sx={{ p: { xs: 2, md: 3 }, minWidth: 0 }}><Stack spacing={2.5}>
        {field('title', 'Article title')}
        {field('description', 'Excerpt / meta description', { rows: 2 })}
        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography variant="subtitle2">Article body</Typography>
            <Button size="small" onClick={() => setPreview(true)}>Preview draft</Button>
          </Stack>
          <RichEditor initialMarkdown={initialBody} onChange={body => change('body', body)} />
        </Box>
        {field('directAnswer', 'Direct answer', { rows: 3 })}
      </Stack></Paper>
      <Stack spacing={1.5} sx={{ minWidth: 0 }}>
        <Section title="Publishing" expanded>
          <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
            <Chip size="small" color={isPublished ? 'success' : 'default'} label={isPublished ? 'Public: Published' : 'Public: Unpublished'} />
            <Chip size="small" variant="outlined" label={row?.status === 'review' ? 'Editorial: Review' : row ? 'Editorial: Draft' : 'Editorial: Unsaved'} />
          </Stack>
          {live && <Typography variant="caption">Published {editorialDate(live.datePublished)}{live.dateModified ? ` · Updated ${editorialDate(live.dateModified)}` : ''}</Typography>}
          {isPublished && <Button size="small" href={canonical} target="_blank" rel="noopener noreferrer">Open public article</Button>}
          {directPublishing && confirmed && release.id !== activeRelease && <Alert severity="success">
            Production verified. Reload to see the current release details.
          </Alert>}
          <Typography variant="body2" color="text.secondary">{directPublishing || runtimePublishing ? 'Save for review. An authorized publisher can release the saved revision.' : 'Save a draft, submit it for review, then prepare a frozen request. An owner releases it through Git/Vercel.'}</Typography>
          <Stack direction="row" useFlexGap flexWrap="wrap" gap={1}>
            <Button disabled={busy} onClick={() => save('draft')} variant="outlined">Save draft</Button>
            <Button disabled={busy} onClick={() => save('review')} variant="contained">Save for review</Button>
            <Button disabled={busy} onClick={() => setPreview(true)}>Preview</Button>
            {runtimePublishing ? <>
              {canPublish && <Button disabled={busy || dirty || row?.status !== 'review' || ['a0009', 'a0010'].includes(id ?? '')}
                onClick={() => setConfirmation('publish')}>{publishLabel}</Button>}
              {editorialRole === 'admin' && isPublished && <Button disabled={busy || dirty}
                onClick={() => setConfirmation('unpublish')}>Unpublish article</Button>}
            </> : directPublishing ? <>
              {canPublish && <Button disabled={busy || dirty || publishing || row?.status !== 'review' || queued}
                onClick={() => setConfirmation('publish')}>{publishLabel}</Button>}
              {editorialRole === 'admin' && <Button disabled={busy || dirty || publishing || queued || !row || !isPublished}
                onClick={() => setConfirmation('unpublish')}>Unpublish article</Button>}
              {editorialRole === 'admin' && queued && release &&
                <Button disabled={busy} onClick={() => setConfirmation({ cancel: release })}>Cancel queued release</Button>}
              {release && canPublish && (release.operation !== 'unpublish' || editorialRole === 'admin')
                && (queued || release.automation_state === 'failed') && release.expected_revision === row?.revision
                && <Button disabled={busy || dirty} onClick={() => setConfirmation(release.operation)}>Retry release</Button>}
            </> : <>
            <Button disabled={busy || dirty || row?.status !== 'review'} onClick={() => setConfirmation('publish')}>Prepare publish</Button>
            <Button disabled={busy || dirty || !row || !live} onClick={() => setConfirmation('unpublish')}>Prepare unpublish</Button></>}
          </Stack>
          {dirty && <Typography variant="caption" color="warning.main">Unsaved changes</Typography>}
          {directPublishing && release && (release.automation_state || release.outcome === 'withdrawn') && <>
            <Typography variant="subtitle2">{release.outcome === 'withdrawn' ? 'Withdrawn' : publishing ? 'Publishing' : queued ? 'Queued' :
              release.automation_state === 'failed' ? 'Publish failed' :
              release.operation === 'publish' ? 'Production verified' : 'Unpublished'}</Typography>
            <Typography variant="caption">Release {release.id}</Typography>
            {confirmed && release.expected_revision !== row?.revision && <Chip size="small" label="Update pending" />}
            {release.feedback && <Alert severity="warning">{release.feedback}</Alert>}
          </>}
          {!directPublishing && release && <>
            <Typography variant="subtitle2">{release.operation} request · {
              release.id === activeRelease ? 'Deployed on this site build' : release.outcome !== 'pending' ? release.outcome
                : release.base_release !== activeRelease ? 'Stale snapshot' : 'Pending owner release'
            }</Typography>
            {release.feedback && <Alert severity="warning">{release.feedback}</Alert>}
            {release.outcome === 'pending' && release.base_release === activeRelease && <>
              <Button disabled={busy} onClick={() => download(release)}>Download frozen request</Button>
              <TextField label="Deployment failure details" value={feedback} onChange={event => setFeedback(event.target.value)} />
              <Stack direction="row" spacing={1}>
                <Button disabled={busy || !feedback.trim()} onClick={() => recordOutcome(release, 'failed')}>Record failure</Button>
                <Button disabled={busy} onClick={() => recordOutcome(release, 'withdrawn')}>Withdraw request</Button>
              </Stack>
            </>}
          </>}
        </Section>
        <Section title="Article identity" expanded>
          <TextField label="Permanent article ID" value={id ?? 'Assigned when first saved'} InputProps={{ readOnly: true }} />
          <TextField select label="Rubric" value={draft.rubric} onChange={event => {
            const rubric = event.target.value as Draft['rubric'];
            setDraft(current => ({ ...current, rubric, rubricSlug: locked ? current.rubricSlug : rubricSlugs[rubric] }));
            setDirty(true);
          }}>
            {Object.entries(rubrics).map(([key, label]) => <MenuItem key={key} value={key}>{label}</MenuItem>)}
          </TextField>
          <TextField label="URL keyword" disabled={locked}
            value={publishedIdentity?.keywordSlug ?? draft.keywordSlug}
            placeholder={draft.title.trim() ? keywordSlug : undefined}
            onChange={event => change('keywordSlug', event.target.value)}
            helperText={locked ? 'This article’s canonical URL is locked.' : 'Optional. Leave blank to generate from the article title.'}
            InputLabelProps={{ shrink: true }} />
          <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{canonical || 'Save a draft to see its canonical URL.'}</Typography>
        </Section>
        <Section title="Author" expanded>
          <TextField select label="Author" value={draft.authorId} onChange={event => {
            const authorId = event.target.value;
            setDraft(current => ({ ...current, authorId, reviewedByAuthorId: current.reviewedByAuthorId === authorId ? undefined : current.reviewedByAuthorId }));
            setDirty(true);
          }}>
            {!authorName && <MenuItem value={draft.authorId}>{draft.authorId} (unavailable)</MenuItem>}
            {authorOptions.map(author => <MenuItem key={author.author_id} value={author.author_id}>{author.document.name}</MenuItem>)}
          </TextField>
          <TextField select label="Actual reviewer (optional)" value={draft.reviewedByAuthorId ?? ''} onChange={event => change('reviewedByAuthorId', event.target.value || undefined)}>
            <MenuItem value="">None</MenuItem>
            {authorOptions.filter(author => author.author_id !== draft.authorId).map(author => <MenuItem key={author.author_id} value={author.author_id}>{author.document.name}</MenuItem>)}
          </TextField>
          <Button component={RouterLink} to="/rf-admin/authors">Manage authors</Button>
        </Section>
        <Section title="SEO settings">
          {field('seoTitle', 'SEO title (optional)', { max: 300 })}
          <Typography variant="caption">Search title preview: {draft.seoTitle?.trim() || draft.title || 'Untitled'} | RED FITNESS</Typography>
          <Typography variant="caption" sx={{ overflowWrap: 'anywhere' }}>{canonical || 'Canonical available after first save.'}</Typography>
          {field('primaryKeyword', 'Primary keyword')}
          <TextField label="Secondary keywords (comma-separated)" value={secondary} onChange={event => { setSecondary(event.target.value); setDirty(true); }} />
          {field('topicCluster', 'Topic cluster')}
          <TextField select label="Search intent" value={draft.searchIntent} onChange={event => change('searchIntent', event.target.value as Draft['searchIntent'])}>
            {['compare', 'prepare', 'plan'].map(intent => <MenuItem key={intent} value={intent}>{intent}</MenuItem>)}
          </TextField>
          <Box component="ul" sx={{ pl: 2.5, my: 0 }}>
            {checks.map(([label, complete]) => <Typography key={label} component="li" variant="body2" color={complete ? 'success.main' : 'text.secondary'}>{complete ? 'Complete' : 'Needs attention'} · {label}</Typography>)}
          </Box>
        </Section>
        <Section title="Cover image">
          {field('image', 'Cover image URL or repository asset')}
          {isEditorialImage(draft.image) && !coverError && <Box component="img" src={draft.image} alt={draft.imageAlt || 'Cover preview'}
            onError={() => setCoverError(true)} onLoad={() => setCoverError(false)} sx={{ width: '100%', maxHeight: 180, objectFit: 'cover', borderRadius: 1 }} />}
          {(coverError || draft.image && !isEditorialImage(draft.image)) && <Alert severity="warning">This URL could not be previewed as a public image.</Alert>}
          {field('imageAlt', 'Cover alt text', { max: 300 })}
          {field('imageCaption', 'Cover caption (optional)', { max: 300 })}
        </Section>
        <Section title="Commercial CTA">
          <TextField select label="Commercial CTA" value={draft.pillarPage} onChange={event => change('pillarPage', event.target.value as Draft['pillarPage'])}>
            {Object.entries(pillars).map(([href, item]) => <MenuItem key={href} value={href}>{item.label}</MenuItem>)}
          </TextField>
        </Section>
        <Section title="Internal linking">
          <Typography variant="body2" color="text.secondary">Automatic suggestions</Typography>
          {automatic.length ? automatic.map(articleId => <Typography key={articleId} variant="body2">{liveArticles.get(articleId)?.title}</Typography>)
            : <Typography variant="body2">Choose a matching rubric, topic cluster, or CTA to get suggestions.</Typography>}
          <FormControlLabel label="Use curated links" control={<Switch checked={draft.relatedArticleIds !== undefined}
            onChange={event => change('relatedArticleIds', event.target.checked ? automatic : undefined)} />} />
          {draft.relatedArticleIds !== undefined && <Autocomplete multiple options={candidates} value={selectedRelated}
            isOptionEqualToValue={(option, value) => option.articleId === value.articleId}
            getOptionLabel={option => `${option.title} · ${option.articleId}`}
            onChange={(_, values) => change('relatedArticleIds', values.map(value => value.articleId))}
            renderInput={params => <TextField {...params} label="Search related articles" />} />}
        </Section>
      </Stack>
    </Box>
    {preview && <ArticlePreview draft={draft} author={authorName} onClose={() => setPreview(false)} />}
    <Dialog open={Boolean(confirmation)} onClose={() => setConfirmation(null)}>
      <DialogTitle>{cancelling ? 'Cancel queued release?' : directPublishing || runtimePublishing ? (confirmation === 'unpublish' ? 'Unpublish article?' : `${publishLabel}?`) : `Prepare ${confirmation} request`}</DialogTitle>
      <DialogContent>{cancelling ? 'Withdraw this queued request and free the publishing queue.' : runtimePublishing
        ? confirmation === 'unpublish' ? 'Remove this article from the website. Republishing will restore the same URL.'
          : 'Publish this reviewed revision to the website.'
        : directPublishing ? 'This releases the saved revision after validation. The public status changes once the release is verified.'
        : 'This freezes the saved revision for the owner. The live article changes after an approved Git/Vercel release.'}</DialogContent>
      <DialogActions><Button onClick={() => setConfirmation(null)}>Cancel</Button>
        <Button variant="contained" onClick={() => {
          if (cancelling) cancelQueued(confirmation.cancel);
          else if (confirmation === 'publish' || confirmation === 'unpublish') prepare(confirmation);
        }}>{cancelling ? 'Confirm cancellation' : directPublishing || runtimePublishing ? 'Confirm release' : 'Prepare request'}</Button></DialogActions>
    </Dialog>
  </Stack>;
}

export default function AdminArticleEditorPage() {
  const { id } = useParams();
  const { search } = useLocation();
  const copy = id ? undefined : new URLSearchParams(search).get('duplicate') ?? undefined;
  return <EditorialAccess><ArticleEditor key={id ?? copy ?? 'new'} id={id} copy={copy} /></EditorialAccess>;
}
