// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMessageDialog as useBaseMessageDialog } from '@cocokits/vue/message-dialog';
import { ThemeProvider } from '@cocokits/vue-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  AlertDialog,
  ConfirmDialog,
  MessageDialogProvider,
  PromptDialog,
  useMessageDialog,
  type MessageDialogApi,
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('style');
});

const grabbed: { themed: MessageDialogApi | null; base: ReturnType<typeof useBaseMessageDialog> | null } = {
  themed: null,
  base: null,
};

const Grab = defineComponent({
  setup() {
    grabbed.themed = useMessageDialog();
    grabbed.base = useBaseMessageDialog();
    return () => null;
  },
});

const app = (override?: string | null): VNode =>
  h(
    ThemeProvider,
    {
      themeConfig: cocokitsThemeConfig,
      ...(override === undefined ? {} : { overrides: { 'message-dialog': { tone: override } } }),
    },
    () => h(MessageDialogProvider, null, () => h(Grab)),
  );

const mount = (override?: string | null): void => {
  render(defineComponent({ setup: () => () => app(override) }));
};

const themed = (): MessageDialogApi => {
  if (!grabbed.themed) throw new Error('no provider mounted');
  return grabbed.themed;
};

const tones = (): { icon: string | null; confirm: string | null }[] =>
  [...document.querySelectorAll<HTMLElement>('.cck-message-dialog')].map((root) => ({
    icon: root.querySelector('.cck-message-dialog__icon')?.getAttribute('data-cck-color') ?? null,
    confirm: root.querySelector('.cck-message-dialog__confirm')?.getAttribute('data-cck-color') ?? null,
  }));

describe('the themed message dialog call', () => {
  it('criterion 16: tone danger draws data-cck-color on the icon and the confirm part only', async () => {
    mount();
    void themed().confirm({ title: 'Delete?', description: 'No undo.', icon: 'close', tone: 'danger' });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'danger', confirm: 'danger' }]);
    expect(document.querySelector('.cck-message-dialog')?.hasAttribute('data-cck-color')).toBe(false);
    expect(document.querySelector('.cck-message-dialog__cancel')?.hasAttribute('data-cck-color')).toBe(false);
  });

  it('renders the default tone when the call has none', async () => {
    mount();
    void themed().alert({ title: 'Saved', description: 'Done.', icon: 'check' });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'brand', confirm: 'brand' }]);
  });

  it('renders the theme provider override when the call has none, and the own value over it', async () => {
    mount('info');
    void themed().alert({ title: 'One', description: 'Done.', icon: 'check' });
    void themed().alert({ title: 'Two', description: 'Done.', icon: 'check', tone: 'warning' });
    await screen.findByRole('alertdialog', { name: 'Two' });
    await waitFor(() => {
      expect(tones()).toEqual([
        { icon: 'info', confirm: 'info' },
        { icon: 'warning', confirm: 'warning' },
      ]);
    });
  });

  it('removes the attribute for null', async () => {
    mount();
    void themed().alert({ title: 'Plain', description: 'Done.', icon: 'check', tone: null });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: null, confirm: null }]);
  });

  it('keeps open dialogs with their own tones, and the base composable renders the default', async () => {
    mount();
    void themed().confirm({ title: 'First', description: 'a', icon: 'close', tone: 'danger' });
    void themed().alert({ title: 'Second', description: 'b', icon: 'check', tone: 'success' });
    void grabbed.base?.alert({ title: 'Third', description: 'c', icon: 'check' });
    await screen.findByRole('alertdialog', { name: 'Third' });
    await waitFor(() => {
      expect(tones()).toEqual([
        { icon: 'danger', confirm: 'danger' },
        { icon: 'success', confirm: 'success' },
        { icon: 'brand', confirm: 'brand' },
      ]);
    });
  });

  it('keeps the object identity and answers like the base call', async () => {
    mount();
    const first = grabbed.themed;
    await nextTick();
    expect(grabbed.themed).toBe(first);
    let answer: unknown = 'pending';
    void themed()
      .confirm({ title: 'Sure?', description: 'x', tone: 'danger' })
      .then((value) => {
        answer = value;
      });
    const dialog = await screen.findByRole('alertdialog');
    dialog.querySelector<HTMLElement>('.cck-message-dialog__confirm')?.click();
    await waitFor(() => {
      expect(answer).toBe(true);
    });
  });
});

describe('the themed message dialog template form', () => {
  const forms: [string, () => VNode, string | null][] = [
    [
      'alert',
      () => h(AlertDialog, { defaultOpen: true, title: 'A', description: 'd', icon: 'check', tone: 'success' }),
      'success',
    ],
    [
      'confirm',
      () => h(ConfirmDialog, { defaultOpen: true, title: 'C', description: 'd', icon: 'close', tone: 'danger' }),
      'danger',
    ],
    [
      'prompt',
      () =>
        h(PromptDialog, {
          defaultOpen: true,
          title: 'P',
          icon: 'check',
          field: { type: 'input', label: 'Name' },
          tone: 'info',
        }),
      'info',
    ],
    ['default', () => h(ConfirmDialog, { defaultOpen: true, title: 'D', description: 'd', icon: 'close' }), 'brand'],
    [
      'null',
      () => h(ConfirmDialog, { defaultOpen: true, title: 'N', description: 'd', icon: 'close', tone: null }),
      null,
    ],
  ];

  it.each(forms)('draws the tone of the %s form', async (_name, form, expected) => {
    render(defineComponent({ setup: () => () => h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, form) }));
    await screen.findByRole(_name === 'prompt' ? 'dialog' : 'alertdialog');
    expect(tones()).toEqual([{ icon: expected, confirm: expected }]);
  });

  it('emits close once with the answer and update:open', async () => {
    const closed = vi.fn();
    const updated = vi.fn();
    render(
      defineComponent({
        setup: () => () =>
          h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, () =>
            h(ConfirmDialog, {
              defaultOpen: true,
              title: 'C',
              description: 'd',
              tone: 'danger',
              onClose: closed,
              'onUpdate:open': updated,
            }),
          ),
      }),
    );
    const dialog = await screen.findByRole('alertdialog');
    dialog.querySelector<HTMLElement>('.cck-message-dialog__confirm')?.click();
    await waitFor(() => {
      expect(closed).toHaveBeenCalledExactlyOnceWith(true);
    });
    expect(updated).toHaveBeenCalledWith(false);
  });

  it('renders nothing on the server while closed', async () => {
    const html = await renderToString(
      h(ThemeProvider, { themeConfig: cocokitsThemeConfig }, () =>
        h(ConfirmDialog, { title: 'C', description: 'd', tone: 'danger' }),
      ),
    );
    expect(html).not.toContain('cck-message-dialog');
  });
});

describe('types of the themed message dialog', () => {
  it('refuses a tone that is not an Active Color family', () => {
    const calls = (dialogs: MessageDialogApi): void => {
      // @ts-expect-error 'nope' is not a tone
      void dialogs.alert({ title: 'A', description: 'd', tone: 'nope' });
    };
    // @ts-expect-error 'nope' is not a tone
    const vnode = h(ConfirmDialog, { title: 'C', description: 'd', tone: 'nope' });
    expect(typeof calls).toBe('function');
    expect(vnode).toBeTruthy();
  });
});
