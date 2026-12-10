// @ts-check
import { articlePath, rubricPath, rubrics } from './index.mjs';

/** @param {(typeof import('./index.mjs').articles)[number]} article */
export const articleBreadcrumbs = article => [
  { label: 'Home', path: '/' },
  { label: 'Articles', path: '/articles' },
  { label: rubrics[article.rubric], path: rubricPath(article.rubric) },
  { label: article.title, path: articlePath(article) },
];
