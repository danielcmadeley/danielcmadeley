import { test } from 'node:test';
import assert from 'node:assert/strict';
import { markdownSections, plainText } from '../src/lib/search-text.ts';

test('markdown becomes plain text', () => {
  assert.equal(plainText('A **bold** [link](/x/) and `code`, ![img](/a.png) _done_.'), 'A bold link and code, done.');
  assert.equal(plainText('> quoted\n- item one\n1. item two'), 'quoted item one item two');
});

test('sections pair with the rendered heading ids and skip code fences', () => {
  const body = 'Intro line.\n\n## Load paths\n\nDown to the ground.\n\n```\n## not a heading\n```\n\n### The `roof`\n\nRafters.';
  const headings = [{ depth: 2, slug: 'load-paths', text: 'Load paths' }, { depth: 3, slug: 'the-roof', text: 'The roof' }];
  const { intro, sections } = markdownSections(body, headings);
  assert.equal(intro, 'Intro line.');
  assert.deepEqual(sections.map(({ slug, heading }) => [slug, heading]), [['load-paths', 'Load paths'], ['the-roof', 'The roof']]);
  assert.equal(sections[0].text, 'Down to the ground.');
});

test('headings with straight quotes match the renderer’s curly ones', () => {
  const { sections } = markdownSections("## What I'd use CFD for\n\nText.", [{ depth: 2, slug: 'what-id-use-cfd-for', text: 'What I’d use CFD for' }]);
  assert.equal(sections[0].slug, 'what-id-use-cfd-for');
});
