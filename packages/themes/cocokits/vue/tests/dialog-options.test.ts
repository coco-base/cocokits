// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/vue';
import { createSSRApp, defineComponent, h, nextTick, ref, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  type DialogPlacement,
} from '../src/index';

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

let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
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

const dialogTree = (own: Options): VNode =>
  h(DialogRoot, { defaultOpen: true, ...(own as object) }, () => [
    h(DialogTrigger, null, () => 'Open'),
    h(DialogContent, { 'aria-label': 'Panel' }, () => [
      h(DialogHeader, null, () => h(DialogTitle, null, () => 'Panel')),
      h(DialogBody, null, () => 'Body'),
      h(DialogFooter, null, () => h(DialogClose, null, () => 'Done')),
    ]),
  ]);

/** `override: null` renders no ThemeProvider. */
const tree = (own: Options, override: Options | null): VNode =>
  override === null
    ? dialogTree(own)
    : h(ThemeProvider, { themeConfig: cocokitsThemeConfig, overrides: { dialog: override } }, () => dialogTree(own));

const read = (): Record<OptionName, string | null> => {
  const out = {} as Record<OptionName, string | null>;
  for (const name of NAMES) {
    const { part, attr } = OPTIONS[name];
    out[name] = document.querySelector(part)?.getAttribute(attr) ?? null;
  }
  return out;
};

const mount = async (own: Options, override: Options | null = {}): Promise<void> => {
  render(defineComponent({ setup: () => () => tree(own, override) }));
  await screen.findByRole('dialog');
};

describe('the Dialog theme options of the Vue theme (value table, rows 1 to 5 and 11)', () => {
  it('row 1: shows size md, placement center and no divider attribute by default', async () => {
    await mount({});
    expect(read()).toEqual({ size: 'md', placement: 'center', headerDivider: null, footerDivider: null });
  });

  it('size full: gives data-size full on the content only', async () => {
    await mount({ size: 'full' });
    expect(read().size).toBe('full');
    expect(document.querySelectorAll('[data-size]')).toHaveLength(1);
  });

  it.each(NAMES)('%s: row 2, the own value over the override', async (name) => {
    const { own, override } = OPTIONS[name];
    await mount({ [name]: own }, { [name]: override });
    expect(read()[name]).toBe(expected(own));
  });

  it.each(NAMES)('%s: row 3, the override alone', async (name) => {
    await mount({}, { [name]: OPTIONS[name].override });
    expect(read()[name]).toBe(expected(OPTIONS[name].override));
  });

  it.each(NAMES)('%s: row 4, null removes the attribute', async (name) => {
    await mount({ [name]: null }, { [name]: OPTIONS[name].override });
    expect(read()[name]).toBeNull();
  });

  it('row 5: a change of the own value updates the open dialog', async () => {
    const placement = ref<DialogPlacement>('end');
    render(
      defineComponent({
        setup: () => () =>
          h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, () => dialogTree({ placement: placement.value })),
      }),
    );
    await screen.findByRole('dialog');
    expect(read().placement).toBe('end');
    placement.value = 'top';
    await nextTick();
    await waitFor(() => {
      expect(read().placement).toBe('top');
    });
  });

  it('puts every option on its own part only', async () => {
    await mount({ size: 'sm', placement: 'end', headerDivider: true, footerDivider: true });
    const content = document.querySelector('.cck-dialog__content');
    const header = document.querySelector('.cck-dialog__header');
    const footer = document.querySelector('.cck-dialog__footer');
    expect(has(content, 'data-header-divider', 'data-footer-divider')).toBe(false);
    expect(has(header, 'data-placement', 'data-footer-divider')).toBe(false);
    expect(has(footer, 'data-placement', 'data-header-divider')).toBe(false);
    expect(screen.getByRole('button', { name: 'Open' }).getAttribute('data-placement')).toBeNull();
  });

  it('row 11: renders no theme attribute without a theme provider', async () => {
    await mount({ placement: 'end', headerDivider: true }, null);
    expect(read()).toEqual({ size: null, placement: null, headerDivider: null, footerDivider: null });
  });
});

describe('the Dialog theme options after hydration', () => {
  const makeApp = (): App =>
    createSSRApp(
      defineComponent({
        setup: () => () => tree({ placement: 'end', headerDivider: true, footerDivider: true }, {}),
      }),
    );

  it('renders no dialog in the server string, and its attributes in the first client render with no warning', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp());
    expect(container.innerHTML).not.toContain('<dialog');
    expect(container.innerHTML).not.toContain('data-placement');
    app = makeApp();
    app.mount(container);
    await vi.waitFor(() => {
      expect(read()).toEqual({ size: 'md', placement: 'end', headerDivider: '', footerDivider: '' });
    });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
