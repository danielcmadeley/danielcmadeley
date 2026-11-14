import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchShortcut } from '../src/lib/search-shortcut.ts';

test('Windows advertises Control rather than the OS-reserved Windows+K', () => {
  for (const platform of ['Win32', 'Win64', 'Windows']) {
    assert.equal(searchShortcut(platform).aria, 'Control+K');
    assert.equal(searchShortcut(platform).spoken, 'Ctrl+K');
  }
});
test('Apple platforms advertise Command+K', () => {
  for (const platform of ['MacIntel', 'Macintosh', 'iPad', 'iPhone']) {
    assert.equal(searchShortcut(platform).aria, 'Meta+K');
    assert.equal(searchShortcut(platform).label, '⌘ K');
  }
});
test('Linux and unknown platforms have a portable Ctrl+K hint', () => {
  for (const platform of ['Linux x86_64', 'Linux armv8l', '']) assert.equal(searchShortcut(platform).aria, 'Control+K');
});
