/**
 * Tells whether the page is in use: visible, and its window not blurred. The window counts as focused at the start,
 * so a frame that never got focus still runs its timers. An element's blur does not count: only the window's own (an event whose target is not the window itself is ignored).
 *
 * @param doc - The document to watch.
 * @param onChange - Receives `true` when the page is visible and the window has focus; it runs once at the start.
 * @returns A function that removes the listeners.
 */
export function watchPageActivity(doc: Document, onChange: (active: boolean) => void): () => void {
  const win = doc.defaultView;
  let hidden = doc.visibilityState === 'hidden';
  let blurred = false;
  const report = (): void => {
    onChange(!hidden && !blurred);
  };
  const onVisibility = (): void => {
    hidden = doc.visibilityState === 'hidden';
    report();
  };
  const onBlur = (event: Event): void => {
    if (event.target !== event.currentTarget) return;
    blurred = true;
    report();
  };
  const onFocus = (event: Event): void => {
    if (event.target !== event.currentTarget) return;
    blurred = false;
    report();
  };
  doc.addEventListener('visibilitychange', onVisibility);
  win?.addEventListener('blur', onBlur);
  win?.addEventListener('focus', onFocus);
  report();
  return () => {
    doc.removeEventListener('visibilitychange', onVisibility);
    win?.removeEventListener('blur', onBlur);
    win?.removeEventListener('focus', onFocus);
  };
}
