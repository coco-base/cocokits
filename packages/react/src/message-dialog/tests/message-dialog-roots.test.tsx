// @vitest-environment jsdom
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MessageDialogProvider } from '../index';
import { Grab, call, stubTopLayer } from './fixtures';
import { containerIn, findIn, type Place } from '../../internal/tests/root-places';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

// No closed root: a dialog without a trigger has no node in one that shows its opener.
const PLACES: ShadowRootMode[][] = [[], ['open'], ['open', 'open']];
const cases = PLACES.map((modes) => ({ modes, name: modes.join(' > ') || 'the page' }));

describe.each(cases)('restoreFocus with a selector in $name', ({ modes }) => {
  it('moves the focus to the match in the root of the opener', async () => {
    const container = containerIn(modes);
    render(
      <MessageDialogProvider>
        <button id="opener">Open</button>
        <button id="target">Target</button>
        <Grab />
      </MessageDialogProvider>,
      { container },
    );
    const root = container.getRootNode() as Place;
    findIn(root, '#opener').focus();
    void call((dialogs) => dialogs.alert({ title: 'Saved', description: 'Done.', restoreFocus: '#target' }));
    await waitFor(() => {
      expect(root.querySelector('dialog[open]')).not.toBeNull();
    });
    fireEvent.click(findIn(root, '.cck-message-dialog__confirm'));
    await waitFor(() => {
      expect(root.activeElement?.id).toBe('target');
    });
  });
});
