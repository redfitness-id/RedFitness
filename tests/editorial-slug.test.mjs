import assert from 'node:assert/strict';
import test from 'node:test';
import { editorialKeywordSlug } from '../src/content/articles/editorial-draft.mjs';
import { articlePath } from '../src/content/articles/index.mjs';

test('article titles normalize Indonesian text, accents, punctuation, and digits', () => {
  assert.equal(editorialKeywordSlug('  Édisi ke–３: Olahraga di Jakarta!  '), 'edisi-ke-3-olahraga-di-jakarta');
  assert.equal(editorialKeywordSlug('  💪  '), 'artikel');
});

test('manual and previously saved keywords are preserved for validation', () => {
  assert.equal(editorialKeywordSlug('New title', ' seo-override '), 'seo-override');
  assert.equal(editorialKeywordSlug('New title', 'Invalid Override'), 'Invalid Override');
});

test('matching titles remain unique through the permanent article ID', () => {
  const identity = { rubricSlug: 'gym-membership', keywordSlug: editorialKeywordSlug('Judul Sama') };
  assert.notEqual(articlePath({ ...identity, articleId: 'a0009' }), articlePath({ ...identity, articleId: 'a0010' }));
});
