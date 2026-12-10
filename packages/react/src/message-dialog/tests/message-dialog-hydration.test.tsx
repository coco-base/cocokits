// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog, MessageDialogProvider } from '../index';
import { Grab, stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const App = (): ReactElement => (
  <MessageDialogProvider>
    <Grab />
    <p>app</p>
    <ConfirmDialog defaultOpen title="Delete?" description="Sure?" />
  </MessageDialogProvider>
);

describe('The message dialogs hydrate', () => {
  it('hydrates without a mismatch or a warning, and an open template form mounts after hydration', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<App />);
    const serverHtml = container.innerHTML;
    expect(serverHtml).toBe('<p>app</p>');
    render(<App />, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.getByRole('alertdialog', { name: 'Delete?' })).toBeTruthy();
    });
    expect(error).not.toHaveBeenCalled();
  });
});
