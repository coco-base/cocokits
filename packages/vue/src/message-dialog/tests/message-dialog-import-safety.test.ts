// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/vue/message-dialog import safety', () => {
  it('imports in plain Node, without window or document, and exports exactly the documented names', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'AlertDialog',
      'ConfirmDialog',
      'MessageDialogProvider',
      'PromptDialog',
      'provideMessageDialogConfig',
      'useMessageDialog',
      'useMessageDialogOpener',
    ]);
  }, 60_000); // first import compiles the whole entry cold, which is slow while other workers run
});
