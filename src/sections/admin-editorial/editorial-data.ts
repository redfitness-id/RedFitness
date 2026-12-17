import { supabase } from 'src/utils/supabase';
import { articles } from 'src/content/articles/index.mjs';
import snapshot from 'src/content/articles/published-snapshot.mjs';

export type Article = (typeof articles)[number];
export type Draft = Omit<Article, 'articleId' | 'datePublished' | 'dateModified'> & { editorialUpdatedAt?: string };
export type Row = { article_id: string; document: Draft; revision: number; status: 'draft' | 'review' };
export type AuthorOption = { author_id: string; document: { name: string } };
export type Request = {
  id: string; article_id: string; operation: 'publish' | 'unpublish'; base_release: string;
  outcome: 'pending' | 'failed' | 'withdrawn'; feedback: string | null;
  automation_state?: 'queued' | 'running' | 'failed' | 'deployed' | null;
  expected_revision?: number;
  deployed_sha?: string | null;
};
export type RuntimePublication = {
  published: boolean;
  identity: Pick<Article, 'rubricSlug' | 'keywordSlug' | 'datePublished' | 'dateModified'> | null;
};

export async function getRuntimePublication(id: string): Promise<RuntimePublication> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Sign in to check the public article status.');
  const params = new URLSearchParams({ path: 'status', id });
  const response = await fetch(`/api/editorial?${params}`, {
    headers: { Authorization: `Bearer ${session.access_token}` },
    cache: 'no-store',
  });
  if (!response.ok) throw new Error('Could not verify the public article status. Reload before editing.');
  return response.json();
}

export const activeRelease = snapshot?.id ?? 'repository-v3';
export const articleAdmin = '/rf-admin/articles';
export const editArticle = (id: string) => `${articleAdmin}/${id}/edit`;
export const liveArticles = new Map(articles.map(article => [article.articleId, article]));

export const emptyDraft: Draft = {
  title: '', keywordSlug: '', rubric: 'membership', rubricSlug: 'gym-membership',
  primaryKeyword: '', secondaryKeywords: [], description: '', image: '', authorId: 'red-fitness',
  topicCluster: '', searchIntent: 'compare', pillarPage: '/membership', directAnswer: '',
  body: '', internalLinkTargets: [],
};

export async function listEditorialArticles() {
  const rows: Row[] = [];
  for (let offset = 0; ; offset += 200) {
    const { data, error } = await supabase.from('editorial_articles')
      .select('article_id,document,revision,status').order('article_id').range(offset, offset + 199);
    if (error) throw error;
    rows.push(...data as Row[]);
    if (data.length < 200) return rows;
  }
}

export async function listEditorialAuthors() {
  const { data, error } = await supabase.from('editorial_authors').select('author_id,document').order('author_id');
  if (error) throw error;
  return data as AuthorOption[];
}

export async function getEditorialArticle(id: string) {
  const { data, error } = await supabase.from('editorial_articles')
    .select('article_id,document,revision,status').eq('article_id', id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Article not found.');
  return data as Row;
}

export function editorialDate(value?: string) {
  if (!value) return '—';
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? '—'
    : new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' }).format(parsed);
}
