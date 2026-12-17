import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { articlePath, articles, getArticle } from '../src/content/articles/index.mjs';
import { authors } from '../src/content/articles/authors.mjs';
import { buildLinkCoverage } from '../src/content/articles/graph.mjs';
import { isEditorialImage, editorialInternalLinks, editorialMetadata } from '../src/content/articles/editorial-draft.mjs';
import snapshot from '../src/content/articles/published-snapshot.mjs';
import { publicPaths } from '../src/seo/routes.mjs';

const snapshotFile = fileURLToPath(new URL('../src/content/articles/published-snapshot.mjs', import.meta.url));
const literal = value => "'" + JSON.stringify(value).replace(/'/g, "''") + "'::jsonb";
const draft = ({ datePublished, dateModified, ...document }) => document;

function seed() {
  console.log('begin;');
  for (const [id, author] of Object.entries(authors)) {
    console.log(`insert into public.editorial_authors (author_id, document) values ('${id}', ${literal(author)}) on conflict do nothing;`);
  }
  for (const { articleId, ...article } of articles) {
    console.log(`insert into public.editorial_articles (number, document) values (${Number(articleId.slice(1))}, ${literal(draft(article))}) on conflict do nothing;`);
  }
  console.log(`select setval('public.editorial_article_number', greatest(9, (select coalesce(max(number), 8) + 1 from public.editorial_articles), (select last_value + case when is_called then 1 else 0 end from public.editorial_article_number)), false);\ncommit;`);
}

export function cleanArticle(input) {
  const fields = ['articleId', 'rubricSlug', 'keywordSlug', 'rubric', 'title',
    'description', 'authorId', 'pillarPage', 'body'];
  const result = Object.fromEntries(fields.map(field => {
    if (typeof input[field] !== 'string' || !input[field].trim()) throw new Error(`Missing ${field}`);
    return [field, input[field]];
  }));
  for (const field of ['image', 'directAnswer']) {
    const value = input[field] ?? '';
    if (typeof value !== 'string') throw new Error(`Invalid ${field}`);
    result[field] = value.trim();
  }
  for (const field of ['primaryKeyword', 'topicCluster', 'searchIntent']) {
    if (input[field] !== undefined && typeof input[field] !== 'string') throw new Error(`Invalid ${field}`);
  }
  Object.assign(result, editorialMetadata(input));
  for (const field of ['seoTitle', 'metaDescription', 'imageAlt', 'imageCaption']) {
    if (input[field] === undefined || input[field] === '') continue;
    if (typeof input[field] !== 'string' || input[field].length > 300) throw new Error(`Invalid ${field}`);
    if (input[field].trim()) result[field] = input[field].trim();
  }
  if (result.image && !isEditorialImage(result.image)) throw new Error('Use a public HTTPS cover URL or repository asset');
  if (!['compare', 'prepare', 'plan'].includes(result.searchIntent)) throw new Error('Invalid search intent');
  for (const field of ['secondaryKeywords', 'relatedArticleIds']) {
    if (input[field] === undefined) continue;
    if (!Array.isArray(input[field]) || input[field].some(item => typeof item !== 'string' || !item.trim())) {
      throw new Error(`Invalid ${field}`);
    }
    result[field] = input[field];
  }
  if (input.reviewedByAuthorId) {
    if (typeof input.reviewedByAuthorId !== 'string') throw new Error('Invalid reviewer');
    result.reviewedByAuthorId = input.reviewedByAuthorId;
  }
  result.internalLinkTargets = editorialInternalLinks(result.body);
  return result;
}

export function cleanAuthor(id, input) {
  const result = { slug: id };
  for (const field of ['name', 'type', 'role', 'biography']) {
    if (typeof input[field] !== 'string' || !input[field].trim()) throw new Error(`Author ${id}: missing ${field}`);
    result[field] = input[field];
  }
  if (!['Person', 'Organization'].includes(result.type) || (id === 'red-fitness' && result.type !== 'Organization')) {
    throw new Error(`Author ${id}: invalid identity type`);
  }
  if (input.image) {
    if (typeof input.image !== 'string' || !isEditorialImage(input.image)) throw new Error(`Author ${id}: invalid image URL`);
    result.image = input.image;
  }
  const existingProfiles = authors[id]?.sameAs;
  if (existingProfiles?.length) result.sameAs = existingProfiles;
  return result;
}

function prepare(request, date) {
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(request.id)
    || request.outcome !== 'pending' || request.base_release !== (snapshot?.id ?? 'repository-v3')) {
    throw new Error('Use a pending request based on the current released snapshot');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '') || new Date(date).toISOString().slice(0, 10) !== date) {
    throw new Error('Supply the confirmed Jakarta release date as YYYY-MM-DD');
  }
  const history = { ...snapshot?.history };
  for (const article of articles) {
    history[article.articleId] = { rubricSlug: article.rubricSlug, keywordSlug: article.keywordSlug, datePublished: article.datePublished, dateModified: article.dateModified };
  }
  const before = getArticle(request.article_id);
  if (request.operation === 'unpublish') {
    if (!before) throw new Error('This article is not in the current release');
    articles.splice(articles.indexOf(before), 1);
  } else if (request.operation === 'publish') {
    const next = cleanArticle(request.payload.article);
    if (next.articleId !== request.article_id) throw new Error('Request article ID mismatch');
    const priorUrl = history[next.articleId];
    if (priorUrl && articlePath(next) !== articlePath({ ...priorUrl, articleId: next.articleId })) {
      throw new Error('Published canonical segments are locked. URL migrations require an explicit redirect release.');
    }
    for (const id of [next.authorId, next.reviewedByAuthorId].filter(Boolean)) {
      if (!Object.hasOwn(request.payload.authors, id)) throw new Error(`Missing frozen author: ${id}`);
      // A direct article release may introduce an author but cannot push an
      // unrelated draft change to an already-public author profile.
      if (!request.automation_state || !authors[id]) authors[id] = cleanAuthor(id, request.payload.authors[id]);
    }
    next.datePublished = priorUrl?.datePublished ?? date;
    if (date < (priorUrl?.dateModified ?? next.datePublished)) throw new Error('Release date precedes the existing editorial date');
    if (priorUrl?.dateModified) next.dateModified = priorUrl.dateModified;
    if (before && !isDeepStrictEqual(draft(before), draft(next)) && date > next.datePublished) next.dateModified = date;
    if (before) articles[articles.indexOf(before)] = next;
    else articles.push(next);
    history[next.articleId] = { rubricSlug: next.rubricSlug, keywordSlug: next.keywordSlug, datePublished: next.datePublished, dateModified: next.dateModified };
  } else {
    throw new Error('Unknown release operation');
  }
  const used = new Set(articles.flatMap(article => [article.authorId, article.reviewedByAuthorId].filter(Boolean)));
  for (const id of Object.keys(authors)) if (!used.has(id)) delete authors[id];
  const coverage = buildLinkCoverage(publicPaths());
  writeFileSync(snapshotFile, `// Generated from an approved editorial request.\nexport default /** @type {import('./editorial-draft.mjs').EditorialSnapshot} */ (${JSON.stringify({
    id: request.id, articles, authors, history,
  }, null, 2)});\n`);
  console.log(`Prepared ${request.operation} for ${request.article_id} in ${request.id}. Validated ${coverage.linkCount} links. Review and build before release.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) try {
  const [command, requestFile, date] = process.argv.slice(2);
  if (command === 'seed') seed();
  else if (command === 'prepare' && requestFile) prepare(JSON.parse(readFileSync(requestFile, 'utf8')), date);
  else throw new Error('Usage: node scripts/editorial-cms.mjs seed | prepare <request.json> <YYYY-MM-DD>');
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
