import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commandRank } from '../src/lib/command-search.ts';

test('a city search finds the city without unrelated fuzzy subsequences', () => {
  assert.ok(commandRank('Leeds', 'Leeds', ['University quarter']) > 0);
  assert.equal(commandRank('Workshop', 'Leeds', ['Selected work & engineering projects']), 0);
  assert.equal(commandRank('Oxford', 'Leeds', ['College lanes · riverside meadows']), 0);
});
test('search finds aliases and multiword topics, ranking titles first', () => {
  assert.ok(commandRank('Library', 'writing', ['Notes & writing']) > 0);
  assert.ok(commandRank('AI Structures', 'structural analysis', ['structural engineering', 'natural-language analysis']) > 0);
  assert.ok(commandRank('Reading', 'read') > commandRank('Library', 'read', ['reading notes']));
  assert.equal(commandRank('Library', 'unknownword'), 0);
});

test('typos and unfinished words still find the page', async () => {
  const { prepare, score } = await import('../src/lib/command-search.ts');
  const wind = prepare({ title: 'A wind engine you can check', description: 'Portal frames under wind load', keywords: ['Eurocode'] });
  assert.ok(score(wind, 'eurocod') > 0, 'word prefix');
  assert.ok(score(wind, 'enigne') > 0, 'one typo');
  assert.ok(score(wind, 'portl frams') > 0, 'typos in two words');
  assert.equal(score(wind, 'wind timber'), 0, 'every term must land');
  assert.equal(score(prepare({ title: 'Survey', text: 'What the workflow needs' }), 'leeds'), 0, 'first letter must match');
});

test('titles outrank body text', async () => {
  const { prepare, score } = await import('../src/lib/command-search.ts');
  const titled = prepare({ title: 'Carbon tool', text: 'A note.' });
  const mentioned = prepare({ title: 'Frames', text: 'This note mentions carbon once.' }, .6);
  assert.ok(score(titled, 'carbon') > score(mentioned, 'carbon'));
});

test('snippets open near the match and trim to whole words', async () => {
  const { snippet } = await import('../src/lib/command-search.ts');
  const text = `${'Opening words that set the scene. '.repeat(10)}Here the load path finally reaches the foundation, and the story ends.`;
  const cut = snippet(text, 'foundation', 80);
  assert.match(cut, /foundation/);
  assert.ok(cut.startsWith('…'));
  assert.ok(cut.length <= 84);
});
