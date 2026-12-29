// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageDialogProvider } from '../index';
import { Grab, api, stubTopLayer } from './fixtures';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe.each(PLACES)('restoreFocus with a selector in roots $modes', ({ modes }) => {
  it('moves the focus to the match in the root of the opener', async () => {
    const container = containerIn(modes);
    const buttons = () => [h('button', { id: 'opener' }, 'Open'), h('button', { id: 'target' }, 'Target'), h(Grab)];
    render({ render: () => h(MessageDialogProvider, null, buttons) }, { container });
    const root = container.getRootNode() as Place;
    findIn(root, '#opener').focus();
    void api().alert({ title: 'Saved', description: 'Done.', restoreFocus: '#target' });
    await vi.waitFor(() => {
      findIn(root, 'dialog[open] .cck-message-dialog__confirm').click();
    });
    await vi.waitFor(() => {
      expect(root.activeElement?.id).toBe('target');
    });
  });
});
