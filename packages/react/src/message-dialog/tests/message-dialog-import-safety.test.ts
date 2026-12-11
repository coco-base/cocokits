// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/message-dialog import safety', () => {
  // The first import compiles the whole entry graph on a cold cache; that takes more than 15 s.
  it('imports in plain Node, without window or document, and exports exactly the documented names', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'AlertDialog',
      'ConfirmDialog',
      'MessageDialogConfigProvider',
      'MessageDialogProvider',
      'PromptDialog',
      'useMessageDialog',
      'useMessageDialogOpener',
    ]);
  }, 60_000);
});
