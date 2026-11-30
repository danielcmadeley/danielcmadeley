import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSearchShortcut, searchShortcut } from '../src/lib/search-shortcut.ts';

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

test('search accepts Ctrl+K everywhere and Command+K on Apple, including non-Latin layouts', () => {
  const ctrlK = { key: 'k', code: 'KeyK', ctrlKey: true };
  for (const platform of ['MacIntel', 'Win32', 'Linux x86_64']) {
    assert.ok(isSearchShortcut(ctrlK, platform));
    assert.ok(isSearchShortcut({ ...ctrlK, key: 'л' }, platform));
    for (const mod of ['shiftKey', 'altKey', 'isComposing', 'metaKey']) {
      assert.equal(isSearchShortcut({ ...ctrlK, [mod]: true }, platform), false);
    }
    assert.equal(isSearchShortcut({ key: 'k', code: 'KeyK', metaKey: true }, platform), platform === 'MacIntel');
  }
});
