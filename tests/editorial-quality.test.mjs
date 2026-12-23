import assert from 'node:assert/strict';
import test from 'node:test';
import { articles } from '../src/content/articles/index.mjs';
import { authors } from '../src/content/articles/authors.mjs';
import { editorialQuality } from '../src/sections/admin-editorial/editorial-quality.mjs';

const article = articles[0];
const context = { authorIds: ['red-fitness'], published: { articles, authors } };

test('editorial suggestions compare normalized keywords while skipping the current article', () => {
  const draft = { ...article, primaryKeyword: 'Pertanyaan SEBELUM daftar membership gym!' };
  assert.ok(editorialQuality(draft, context).some(message => message.startsWith('Primary keyword matches a0001')));
  assert.ok(!editorialQuality(draft, { ...context, articleId: article.articleId }).some(message => message.includes('matches a0001')));
  const overlap = editorialQuality({ ...draft, primaryKeyword: 'other' }, context);
  assert.ok(overlap.some(message => message.startsWith('Check for overlapping intent with a0001')));
});

test('editorial suggestions point out missing answers, headings, sources, links and people without changing the draft', () => {
  const draft = Object.freeze({
    ...article, authorId: 'missing', reviewedByAuthorId: 'missing', directAnswer: '',
    body: ['```md\n## Not a heading\n```', '[Broken](/clubs/not-listed)', '[Legacy](/highligth)',
      '[Article](/articles/a0005)', '[Missing article](/articles/a9999)', '[Unknown profile](/authors/missing)',
      '[Contact](https://wa.me/12345678)', '[Relative](guide)'].join('\n\n'),
  });
  const summary = editorialQuality(draft, context).join('\n');
  for (const phrase of [
    'Add a direct answer', 'descriptive section headings', 'reliable source', 'contextual link to /membership',
    'Choose an author', 'different listed reviewer', '/clubs/not-listed', 'Use the canonical link /highlight',
    '/articles/a9999', '/authors/missing', 'Check link format: guide',
  ]) assert.ok(summary.includes(phrase), phrase);
  assert.doesNotMatch(summary, /Check internal link \/articles\/a0005/);
  assert.equal(draft.directAnswer, '');
});

test('links use the loaded catalog and partial checks remain available during a catalog outage', () => {
  const draft = { ...article, directAnswer: article.description, body: [
    '## Membership options', '[Pillar][membership]', '[Author](/authors/red-fitness)', '[Missing](/articles/a9000)',
    '[Evidence](https://www.example.org/evidence)', '', '[membership]: https://www.redfitness.co.id/membership?utm_source=google',
  ].join('\n\n') };
  const summary = editorialQuality(draft, context).join('\n');
  assert.match(summary, /repeats the title or excerpt/);
  assert.match(summary, /Check internal link \/articles\/a9000/);
  assert.doesNotMatch(summary, /reliable source|descriptive section headings|contextual link|Check internal link \/authors/);
  const offline = editorialQuality(draft, { authorIds: context.authorIds }).join('\n');
  assert.match(offline, /repeats the title or excerpt/);
  assert.doesNotMatch(offline, /keyword matches|Check internal link \/(articles|authors)/);
});
