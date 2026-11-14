import { test } from 'node:test';
import assert from 'node:assert/strict';
import { commandRank } from '../src/lib/command-search.ts';

test('a city search finds the city without unrelated fuzzy subsequences', () => {
  assert.equal(commandRank('Leeds', 'Leeds', ['University quarter']), 1);
  assert.equal(commandRank('Workshop', 'Leeds', ['Selected work & engineering projects']), 0);
  assert.equal(commandRank('Oxford', 'Leeds', ['College lanes · riverside meadows']), 0);
});
test('search finds aliases and multiword topics, ranking titles first', () => {
  assert.ok(commandRank('Library', 'writing', ['Notes & writing']) > 0);
  assert.ok(commandRank('AI Structures', 'structural analysis', ['structural engineering', 'natural-language analysis']) > 0);
  assert.ok(commandRank('Reading', 'read') > commandRank('Library', 'read', ['reading notes']));
  assert.equal(commandRank('Library', 'unknownword'), 0);
});
