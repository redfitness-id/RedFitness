// The owner-reviewed Git release replaces this file with a published catalog.
// Supabase drafts and release requests are never loaded by the public build.
export default /** @type {{
  id: string,
  articles: import('./index.mjs').Article[],
  authors: Record<string, import('./authors.mjs').Author>,
  history: Record<string, { rubricSlug: string, keywordSlug: string, datePublished: string, dateModified?: string }>
} | null} */ (null);
