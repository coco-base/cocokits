import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { stubOverlayApis } from './overlay-stubs';
import { dialogElement, setup } from './fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

describe('message dialog accessibility', () => {
  it('has no axe violation in an open alert, confirm and prompt', async () => {
    const host = await setup();
    const open = [
      () => host.dialogs.alert({ title: 'Saved', description: 'Stored.', closable: true, icon: 'check' }),
      () => host.dialogs.confirm({ title: 'Delete?', description: 'Gone.' }),
      () => host.dialogs.prompt({ title: 'Rename', field: { type: 'input', label: 'Name' } }),
    ];
    for (const start of open) {
      const ref = start();
      await dialogElement();
      expect((await axe(document.body)).violations).toEqual([]);
      ref.close();
      await vi.waitFor(() => {
        expect(ref.getState()).toBe('closed');
      });
    }
  });
});
