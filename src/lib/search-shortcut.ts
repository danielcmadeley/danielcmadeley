/** Win+K belongs to Windows Cast; advertise Ctrl+K outside Apple platforms. */
export function searchShortcut(platform: string) {
  const apple = /Mac|iPhone|iPad|iPod/i.test(platform);
  return apple
    ? { label: '⌘ K', spoken: 'Command+K', aria: 'Meta+K' }
    : { label: 'Ctrl K', spoken: 'Ctrl+K', aria: 'Control+K' };
}

export function isSearchShortcut(event: KeyboardEvent, platform: string) {
  if (event.isComposing || event.altKey || event.shiftKey || (event.ctrlKey && event.metaKey)) return false;
  const modifier = event.ctrlKey || (event.metaKey && searchShortcut(platform).aria === 'Meta+K');
  return modifier && (event.key.toLowerCase() === 'k' || event.code === 'KeyK');
}
