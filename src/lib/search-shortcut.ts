/** Win+K belongs to Windows Cast; advertise Ctrl+K outside Apple platforms. */
export function searchShortcut(platform: string) {
  const apple = /Mac|iPhone|iPad|iPod/i.test(platform);
  return apple
    ? { label: '⌘ K', spoken: 'Command+K', aria: 'Meta+K' }
    : { label: 'Ctrl K', spoken: 'Ctrl+K', aria: 'Control+K' };
}
