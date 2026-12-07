// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Example, pressedNames } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const parse = (html: string): HTMLElement => {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
};

describe('ToggleGroup server render', () => {
  it('renders the roles, the state, the data attributes and no tabindex', () => {
    const container = parse(renderToString(<Example defaultValue="italic" required orientation="vertical" />));
    const root = container.querySelector('[role="radiogroup"]');
    expect(root?.className).toBe('cck-toggle-group');
    expect(root?.getAttribute('aria-required')).toBe('true');
    expect(root?.getAttribute('aria-orientation')).toBe('vertical');
    expect(root?.getAttribute('data-orientation')).toBe('vertical');
    expect(root?.hasAttribute('data-required')).toBe(true);
    const radios = [...container.querySelectorAll('[role="radio"]')];
    expect(radios.map((radio) => radio.getAttribute('aria-checked'))).toEqual(['false', 'true', 'false']);
    expect(radios[1]?.hasAttribute('data-pressed')).toBe(true);
    expect(radios.some((radio) => radio.hasAttribute('tabindex'))).toBe(false);
  });

  it('renders the hidden inputs of the pressed values', () => {
    const container = parse(renderToString(<Example multiple name="format" defaultValue={['underline', 'bold']} />));
    const inputs = [...container.querySelectorAll('input')];
    expect(inputs.map((input) => [input.getAttribute('name'), input.getAttribute('value')])).toEqual([
      ['format', 'underline'],
      ['format', 'bold'],
    ]);
    expect(container.querySelector('[role="group"]')?.hasAttribute('data-multiple')).toBe(true);
  });

  it('renders the blocking input of a required empty group', () => {
    const container = parse(renderToString(<Example required />));
    const inputs = [...container.querySelectorAll('input')];
    expect(inputs).toHaveLength(1);
    expect(inputs[0]?.hasAttribute('required')).toBe(true);
  });
});

describe('ToggleGroup hydration', () => {
  it('hydrates without a warning and keeps the roles, the state and the hidden inputs', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Example name="align" defaultValue="italic" />);
    const serverAttributes = [...container.querySelectorAll('.cck-toggle, .cck-toggle-group, input')].map((element) =>
      element
        .getAttributeNames()
        .filter((name) => name !== 'tabindex')
        .sort()
        .join(','),
    );
    render(<Example name="align" defaultValue="italic" />, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    const clientAttributes = [...container.querySelectorAll('.cck-toggle, .cck-toggle-group, input')].map((element) =>
      element
        .getAttributeNames()
        .filter((name) => name !== 'tabindex')
        .sort()
        .join(','),
    );
    expect(clientAttributes).toEqual(serverAttributes);
    expect(pressedNames(container)).toEqual(['Italic']);
    const radios = screen.getAllByRole('radio');
    expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
    await userEvent.click(radios[2]);
    expect(pressedNames(container)).toEqual(['Underline']);
    expect(container.querySelector<HTMLInputElement>('input')?.value).toBe('underline');
  });

  it('hydrates a multiple group and a group without a value, with the tab stop on the first Toggle', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<Example multiple />);
    render(<Example multiple />, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(
      screen
        .getAllByRole('button')
        .filter((button) => button.classList.contains('cck-toggle'))
        .map((button) => button.tabIndex),
    ).toEqual([0, -1, -1]);
  });
});
