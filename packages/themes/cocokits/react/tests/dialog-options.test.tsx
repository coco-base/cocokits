// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { Dialog, type DialogPlacement } from '../src/index';

/** jsdom has no top layer and no modal dialog: the stubs show a popover and mark a modal dialog as open. */
beforeEach(() => {
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

type Value = string | boolean | null | undefined;
type OptionName = 'size' | 'placement' | 'headerDivider' | 'footerDivider';
type Options = Partial<Record<OptionName, Value>>;

/** The part each option is drawn on, and the values of the value table for it. */
const OPTIONS: Record<
  OptionName,
  { readonly part: string; readonly attr: string; readonly own: Value; readonly override: Value }
> = {
  size: { part: '.cck-dialog__content', attr: 'data-size', own: 'sm', override: 'lg' },
  placement: { part: '.cck-dialog__content', attr: 'data-placement', own: 'end', override: 'start' },
  headerDivider: { part: '.cck-dialog__header', attr: 'data-header-divider', own: true, override: true },
  footerDivider: { part: '.cck-dialog__footer', attr: 'data-footer-divider', own: true, override: true },
};
const NAMES = Object.keys(OPTIONS) as OptionName[];

const expected = (value: Value): string | null => {
  if (value === null || value === false || value === undefined) return null;
  return value === true ? '' : value;
};

/** Whether the element has any of the attributes. */
const has = (element: Element | null | undefined, ...names: string[]): boolean =>
  names.some((name) => element?.hasAttribute(name) === true);

function App({ own, override }: { own: Options; override?: Options | null }): ReactElement {
  const ui = (
    <Dialog.Root defaultOpen {...(own as object)}>
      <Dialog.Trigger>Open</Dialog.Trigger>
      <Dialog.Content aria-label="Panel">
        <Dialog.Header>
          <Dialog.Title>Panel</Dialog.Title>
        </Dialog.Header>
        <Dialog.Body>Body</Dialog.Body>
        <Dialog.Footer>
          <Dialog.Close>Done</Dialog.Close>
        </Dialog.Footer>
      </Dialog.Content>
    </Dialog.Root>
  );
  if (override === null) return ui;
  return (
    <StrictMode>
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ dialog: override ?? {} }}>
        {ui}
      </ThemeProvider>
    </StrictMode>
  );
}

const read = (): Record<OptionName, string | null> => {
  const out = {} as Record<OptionName, string | null>;
  for (const name of NAMES) {
    const { part, attr } = OPTIONS[name];
    out[name] = document.querySelector(part)?.getAttribute(attr) ?? null;
  }
  return out;
};

describe('the Dialog theme options of the React theme (value table, rows 1 to 5 and 11)', () => {
  it('row 1: shows size md, placement center and no divider attribute by default', () => {
    render(<App own={{}} />);
    expect(read()).toEqual({ size: 'md', placement: 'center', headerDivider: null, footerDivider: null });
  });

  it.each(NAMES)('%s: row 2, the own value over the override', (name) => {
    const { own, override } = OPTIONS[name];
    render(<App own={{ [name]: own }} override={{ [name]: override }} />);
    expect(read()[name]).toBe(expected(own));
  });

  it.each(NAMES)('%s: row 3, the override alone', (name) => {
    render(<App own={{}} override={{ [name]: OPTIONS[name].override }} />);
    expect(read()[name]).toBe(expected(OPTIONS[name].override));
  });

  it.each(NAMES)('%s: row 4, null removes the attribute', (name) => {
    render(<App own={{ [name]: null }} override={{ [name]: OPTIONS[name].override }} />);
    expect(read()[name]).toBeNull();
  });

  it('row 5: a change of the own value updates the open dialog', () => {
    const { rerender } = render(<App own={{ placement: 'end' }} />);
    expect(read().placement).toBe('end');
    rerender(<App own={{ placement: 'top' }} />);
    expect(read().placement).toBe('top');
  });

  it('puts every option on its own part only', () => {
    render(<App own={{ size: 'sm', placement: 'end', headerDivider: true, footerDivider: true }} />);
    const content = document.querySelector('.cck-dialog__content');
    const header = document.querySelector('.cck-dialog__header');
    const footer = document.querySelector('.cck-dialog__footer');
    expect(has(content, 'data-header-divider', 'data-footer-divider')).toBe(false);
    expect(has(header, 'data-placement', 'data-footer-divider')).toBe(false);
    expect(has(footer, 'data-placement', 'data-header-divider')).toBe(false);
    expect(screen.getByRole('button', { name: 'Open' }).getAttribute('data-placement')).toBeNull();
  });

  it('accepts every placement value', () => {
    const values: DialogPlacement[] = ['center', 'start', 'end', 'top', 'bottom'];
    for (const value of values) {
      const { unmount } = render(<App own={{ placement: value }} />);
      expect(read().placement).toBe(value);
      unmount();
    }
  });

  it('accepts size full: data-size full on the content only', () => {
    render(<App own={{ size: 'full' }} />);
    expect(read().size).toBe('full');
    expect(document.querySelector('.cck-dialog__header')?.hasAttribute('data-size')).toBe(false);
    expect(document.querySelector('.cck-dialog__footer')?.hasAttribute('data-size')).toBe(false);
  });

  it('row 11: renders no theme attribute without a theme provider', () => {
    render(<App own={{ placement: 'end', headerDivider: true }} override={null} />);
    expect(read()).toEqual({ size: null, placement: null, headerDivider: null, footerDivider: null });
  });
});

describe('the Dialog theme options after hydration', () => {
  it('renders no dialog in the server string, and its attributes in the first client render with no warning', async () => {
    const own = { placement: 'end', headerDivider: true, footerDivider: true } as const;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(<App own={own} />);
    expect(container.innerHTML).not.toContain('<dialog');
    expect(container.innerHTML).not.toContain('data-placement');
    render(<App own={own} />, { container, hydrate: true });
    await screen.findByRole('dialog');
    expect(read()).toEqual({ size: 'md', placement: 'end', headerDivider: '', footerDivider: '' });
    expect(error).not.toHaveBeenCalled();
  });
});
