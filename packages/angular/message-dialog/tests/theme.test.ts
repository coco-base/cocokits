import { provideCckTheme } from '@cocokits/angular-core';
import { messageDialogAnatomy } from '@cocokits/machines/message-dialog';
import { defineThemeConfig } from '@cocokits/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import { dialogElement, part, setup } from './fixtures';

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    [messageDialogAnatomy.block]: {
      probe: {
        attrName: 'probe',
        values: ['on'],
        default: 'on',
        partNames: ['root', 'icon', 'field', 'cancel', 'confirm'],
      },
    },
  },
});

describe('the theme attributes of a message dialog', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('style');
    document.body.innerHTML = '';
  });

  it('every part binds its own record, the root on the host of the view', async () => {
    const host = await setup([provideCckTheme(themeConfig)]);
    host.dialogs.prompt({ title: 'Ask', icon: 'check', field: { type: 'input', label: 'Name' } });
    await dialogElement();
    expect(document.querySelector('.cck-message-dialog')?.getAttribute('data-probe')).toBe('on');
    for (const name of ['icon', 'field', 'cancel', 'confirm']) {
      expect(part(name).getAttribute('data-probe'), name).toBe('on');
    }
  });
});
