import assert from 'node:assert/strict';
import test from 'node:test';
import { flattenExtensions, sortExtensions } from '@tiptap/core';
import { MarkdownManager } from '@tiptap/markdown';
import { articles } from '../src/content/articles/index.mjs';
import { editorialInternalLinks } from '../src/content/articles/editorial-draft.mjs';
import { editorialExtensions } from '../src/sections/admin-editorial/editor-extensions.mjs';

const editor = new MarkdownManager({
  extensions: sortExtensions(flattenExtensions(editorialExtensions)), markedOptions: { gfm: true },
});

test('the editorial editor preserves the original eight Markdown articles', () => {
  const originals = articles.filter(a => /^a000[1-8]$/.test(a.articleId));
  assert.equal(originals.length, 8);
  for (const article of originals) {
    const body = article.body.trim();
    const visual = editor.parse(body);
    assert.deepEqual(editor.parse(editor.serialize(visual)), visual, article.articleId);
    assert.deepEqual(editorialInternalLinks(editor.serialize(visual)), article.internalLinkTargets);
  }
});

test('rich formatting, image alt text, links and GFM tables survive Markdown round-trip', () => {
  const input = [
    '## Heading', '### Subtitle', '**Bold** and *italic* with [an article](/articles/a0001).',
    '1. First\n2. Second', '- One\n- Two', '> Quoted text', '[External](https://example.org/)',
    '![Cover explanation](/assets/background/member.webp)', '| Key | Value |\n| --- | --- |\n| One | Two |',
  ].join('\n\n');
  const visual = editor.parse(input);
  const markdown = editor.serialize(visual);
  assert.deepEqual(editor.parse(markdown), visual);
  assert.match(markdown, /!\[Cover explanation\]/);
  assert.match(markdown, /\| Key/);
  assert.deepEqual(editorialInternalLinks(markdown), ['/articles/a0001']);
});
