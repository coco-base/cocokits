// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, checkbox, item, selectedKeys } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Tree hydration', () => {
  it('hydrates the server markup without a mismatch, then a click selects', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const ui = <Example selectionMode="single" defaultExpandedKeys={['src']} defaultValue={['index']} />;
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    const serverHtml = container.innerHTML;
    render(ui, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(selectedKeys()).toEqual(['index']);
    await userEvent.click(item('zeta'));
    expect(selectedKeys()).toEqual(['zeta']);
  });

  it('learns a disabled item at mount and moves the tab stop off it', () => {
    const ui = (
      <Example
        items={[
          { id: 'a', name: 'a', locked: true },
          { id: 'b', name: 'b' },
        ]}
        strict={false}
      />
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    render(ui, { container, hydrate: true });
    expect(item('a').getAttribute('tabindex')).toBe('-1');
    expect(item('b').getAttribute('tabindex')).toBe('0');
  });

  it('hydrates a mixed folder of a cascading tree without a mismatch, then a checkbox click cascades', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ui = (
      <Example
        selectionMode="multiple"
        propagateSelect
        bubbleSelect
        checkbox
        defaultExpandedKeys={['src', 'app']}
        defaultValue={['main']}
      />
    );
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    const serverHtml = container.innerHTML;
    render(ui, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
    expect(item('app').getAttribute('aria-checked')).toBe('mixed');
    await userEvent.click(checkbox('util'));
    expect(item('app').getAttribute('aria-checked')).toBe('true');
    expect(item('src').getAttribute('aria-checked')).toBe('mixed');
  });
});
