// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { StrictMode, useEffect, type ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useMessageDialog as useBaseMessageDialog } from '@cocokits/react/message-dialog';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  AlertDialog,
  ConfirmDialog,
  MessageDialogProvider,
  PromptDialog,
  useMessageDialog,
  type MessageDialogApi,
} from '../src/index';
import { themed } from './helpers';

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

const grabbed: { themedApi: MessageDialogApi | null; baseApi: ReturnType<typeof useBaseMessageDialog> | null } = {
  themedApi: null,
  baseApi: null,
};

function Grab(): null {
  const themedApi = useMessageDialog();
  const baseApi = useBaseMessageDialog();
  useEffect(() => {
    grabbed.themedApi = themedApi;
    grabbed.baseApi = baseApi;
  });
  return null;
}

function App({ override }: { override?: string | null }): ReactElement {
  return (
    <StrictMode>
      <ThemeProvider
        themeConfig={cocokitsThemeConfig}
        {...(override === undefined ? {} : { overrides: { 'message-dialog': { tone: override } } })}
      >
        <MessageDialogProvider>
          <Grab />
        </MessageDialogProvider>
      </ThemeProvider>
    </StrictMode>
  );
}

const tones = (): { icon: string | null; confirm: string | null }[] =>
  [...document.querySelectorAll<HTMLElement>('.cck-message-dialog')].map((root) => ({
    icon: root.querySelector('.cck-message-dialog__icon')?.getAttribute('data-cck-color') ?? null,
    confirm: root.querySelector('.cck-message-dialog__confirm')?.getAttribute('data-cck-color') ?? null,
  }));

const themedApi = (): MessageDialogApi => {
  if (!grabbed.themedApi) throw new Error('no provider mounted');
  return grabbed.themedApi;
};

const run = (fn: (api: MessageDialogApi) => Promise<unknown>): void => {
  act(() => {
    void fn(themedApi());
  });
};

describe('the themed message dialog call', () => {
  it('criterion 16: tone danger draws data-cck-color on the icon and the confirm part only', async () => {
    render(<App />);
    run((dialogs) => dialogs.confirm({ title: 'Delete?', description: 'No undo.', icon: 'close', tone: 'danger' }));
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'danger', confirm: 'danger' }]);
    expect(document.querySelector('.cck-message-dialog')?.hasAttribute('data-cck-color')).toBe(false);
    expect(document.querySelector('.cck-message-dialog__cancel')?.hasAttribute('data-cck-color')).toBe(false);
  });

  it('renders the default tone when the call has none', async () => {
    render(<App />);
    run((dialogs) => dialogs.alert({ title: 'Saved', description: 'Done.', icon: 'check' }));
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'brand', confirm: 'brand' }]);
  });

  it('renders the theme provider override when the call has none, and the own value over it', async () => {
    render(<App override="info" />);
    run((dialogs) => dialogs.alert({ title: 'One', description: 'Done.', icon: 'check' }));
    await screen.findByRole('alertdialog', { name: 'One' });
    expect(tones()).toEqual([{ icon: 'info', confirm: 'info' }]);
    cleanup();
    document.body.innerHTML = '';
    render(<App override="info" />);
    run((dialogs) => dialogs.alert({ title: 'Two', description: 'Done.', icon: 'check', tone: 'warning' }));
    await screen.findByRole('alertdialog', { name: 'Two' });
    expect(tones()).toEqual([{ icon: 'warning', confirm: 'warning' }]);
  });

  it('removes the attribute for null', async () => {
    render(<App />);
    run((dialogs) => dialogs.alert({ title: 'Plain', description: 'Done.', icon: 'check', tone: null }));
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: null, confirm: null }]);
  });

  it('keeps two dialogs open at once with their own tones, and the base hook renders the default', async () => {
    render(<App />);
    run((dialogs) => dialogs.confirm({ title: 'First', description: 'a', icon: 'close', tone: 'danger' }));
    run((dialogs) => dialogs.alert({ title: 'Second', description: 'b', icon: 'check', tone: 'success' }));
    act(() => {
      void grabbed.baseApi?.alert({ title: 'Third', description: 'c', icon: 'check' });
    });
    await screen.findByRole('alertdialog', { name: 'Third' });
    expect(tones()).toEqual([
      { icon: 'danger', confirm: 'danger' },
      { icon: 'success', confirm: 'success' },
      { icon: 'brand', confirm: 'brand' },
    ]);
  });

  it('keeps the object identity and answers like the base call', async () => {
    render(<App />);
    const first = grabbed.themedApi;
    let answer: unknown = 'pending';
    act(() => {
      void grabbed.themedApi?.confirm({ title: 'Sure?', description: 'x', tone: 'danger' }).then((value) => {
        answer = value;
      });
    });
    const dialog = await screen.findByRole('alertdialog');
    const confirm = dialog.querySelector<HTMLElement>('.cck-message-dialog__confirm');
    expect(confirm).not.toBeNull();
    act(() => {
      confirm?.click();
    });
    await waitFor(() => {
      expect(answer).toBe(true);
    });
    expect(grabbed.themedApi).toBe(first);
  });
});

describe('the themed message dialog template form', () => {
  it('draws the tone of each of the three forms and takes the default and null', () => {
    const cases: [ReactElement, string | null][] = [
      [<AlertDialog key="a" defaultOpen title="A" description="d" icon="check" tone="success" />, 'success'],
      [<ConfirmDialog key="c" defaultOpen title="C" description="d" icon="close" tone="danger" />, 'danger'],
      [
        <PromptDialog
          key="p"
          defaultOpen
          title="P"
          icon="check"
          field={{ type: 'input', label: 'Name' }}
          tone="info"
        />,
        'info',
      ],
      [<ConfirmDialog key="d" defaultOpen title="D" description="d" icon="close" />, 'brand'],
      [<ConfirmDialog key="n" defaultOpen title="N" description="d" icon="close" tone={null} />, null],
    ];
    for (const [ui, expected] of cases) {
      const view = render(themed(ui));
      expect(tones()).toEqual([{ icon: expected, confirm: expected }]);
      view.unmount();
      document.body.innerHTML = '';
    }
  });

  it('renders nothing on the server while closed', () => {
    const html = renderToString(
      <ThemeProvider themeConfig={cocokitsThemeConfig}>
        <ConfirmDialog title="C" description="d" tone="danger" />
      </ThemeProvider>,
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
    const element = <ConfirmDialog title="C" description="d" tone="nope" />;
    expect(typeof calls).toBe('function');
    expect(element).toBeTruthy();
  });
});
