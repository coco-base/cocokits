// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast, createToastManager, type ToastAddOptions } from '../index';
import { AddButton, Example, advance, find, stubPopover, toastElements } from './fixtures';

beforeEach(() => {
  stubPopover();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

async function open(options?: ToastAddOptions, props: Parameters<typeof Example>[0] = {}): Promise<void> {
  render(<Example options={options} {...props} />);
  await userEvent.click(screen.getByRole('button', { name: 'Add' }));
  await advance(10);
}

describe('Toast parts', () => {
  it('draws the default layout with the classes, roles and ids of the anatomy', async () => {
    await open({
      title: 'Saved',
      description: 'Your changes are saved.',
      type: 'success',
      actionProps: { label: 'Undo' },
    });
    const viewport = document.querySelector('.cck-toast__viewport');
    expect(viewport?.getAttribute('role')).toBe('region');
    expect(viewport?.getAttribute('aria-label')).toBe('Notifications (F8)');
    expect(viewport?.getAttribute('tabindex')).toBe('-1');
    const [root] = toastElements();
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-modal')).toBe('false');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('data-state')).toBe('open');
    expect(root.getAttribute('data-type')).toBe('success');
    expect(root.hasAttribute('data-limited')).toBe(false);
    const title = root.querySelector('.cck-toast__title');
    const description = root.querySelector('.cck-toast__description');
    expect(title?.textContent).toBe('Saved');
    expect(description?.textContent).toBe('Your changes are saved.');
    expect(root.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(root.getAttribute('aria-describedby')).toBe(description?.id);
    expect(title?.id).toMatch(/-title$/);
    const action = root.querySelector('.cck-toast__action');
    expect(action?.tagName).toBe('BUTTON');
    expect(action?.getAttribute('type')).toBe('button');
    expect(action?.textContent).toBe('Undo');
    const close = root.querySelector('.cck-toast__close');
    expect(close?.getAttribute('aria-label')).toBe('Close');
    expect(close?.querySelector('svg')).not.toBeNull();
  });

  it('labels the root by the description when there is no title, and sets no data-type without a type', async () => {
    await open({ description: 'Only text' });
    const [root] = toastElements();
    const description = root.querySelector('.cck-toast__description');
    expect(root.getAttribute('aria-labelledby')).toBe(description?.id);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.hasAttribute('data-type')).toBe(false);
    expect(root.querySelector('.cck-toast__title')).toBeNull();
    expect(root.querySelector('.cck-toast__action')).toBeNull();
  });

  it('renders an empty root without content', async () => {
    render(
      <Toast.Provider>
        <Toast.Viewport>
          <Toast.Root toast={{ id: 'a', title: 'Saved', icon: 'check', open: true, limited: false }} />
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    const [root] = toastElements();
    expect(root.childNodes).toHaveLength(0);
    expect(root.hasAttribute('aria-labelledby')).toBe(false);
  });

  it.each([
    ['Toast.Action', Toast.Action],
    ['Toast.Close', Toast.Close],
  ])(
    'keeps %s a native button by default, and a button role on another element with nativeButton={false}',
    async (_name, Part) => {
      const onClick = vi.fn();
      const toast = { id: 'a', open: true, limited: false, actionProps: { label: 'Go' } };
      render(
        <Toast.Provider>
          <Toast.Viewport>
            <Toast.Root toast={toast}>
              <Part data-kind="native" />
              <Part data-kind="other" nativeButton={false} render={<span />} onClick={onClick} />
            </Toast.Root>
          </Toast.Viewport>
        </Toast.Provider>,
      );
      await advance(10);
      const native = find('[data-kind="native"]');
      expect(native.tagName).toBe('BUTTON');
      expect(native.getAttribute('type')).toBe('button');
      expect(native.hasAttribute('role')).toBe(false);
      const other = find('[data-kind="other"]');
      expect(other.tagName).toBe('SPAN');
      expect(other.getAttribute('role')).toBe('button');
      expect(other.getAttribute('tabindex')).toBe('0');
      expect(other.hasAttribute('type')).toBe(false);
      other.focus();
      await userEvent.keyboard('{Enter}');
      expect(onClick).toHaveBeenCalledTimes(1);
      await userEvent.keyboard(' ');
      expect(onClick).toHaveBeenCalledTimes(2);
    },
  );

  it.each([
    ['Toast.Action', Toast.Action],
    ['Toast.Close', Toast.Close],
  ])('logs a CocoKits error when the element of %s does not match nativeButton', async (name, Part) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <Toast.Provider>
        <Toast.Viewport>
          <Toast.Root toast={{ id: 'a', open: true, limited: false, actionProps: { label: 'Go' } }}>
            <Part render={<span />} />
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    expect(error).toHaveBeenCalledWith(expect.stringContaining(`CocoKits: <${name}> expects a native <button>`));
    error.mockRestore();
  });

  it('lets the own aria-label of the viewport win over labels, and takes labels again without it', async () => {
    const view = (own: string | undefined): ReactElement => (
      <Toast.Provider>
        <Toast.Viewport labels={{ viewport: () => 'Messages' }} aria-label={own} />
      </Toast.Provider>
    );
    const { rerender } = render(view('own'));
    await advance(20);
    expect(find('.cck-toast__viewport').getAttribute('aria-label')).toBe('own');
    rerender(view(undefined));
    expect(find('.cck-toast__viewport').getAttribute('aria-label')).toBe('Messages');
    rerender(view(''));
    expect(find('.cck-toast__viewport').getAttribute('aria-label')).toBe('Messages');
  });

  it('keeps labels.close with an empty aria-label and aria-labelledby on the close button', async () => {
    const manager = createToastManager();
    function List(): ReactElement[] {
      return Toast.useToastManager().toasts.map((toast) => (
        <Toast.Root key={toast.id} toast={toast}>
          <Toast.Close aria-label="" aria-labelledby="" />
        </Toast.Root>
      ));
    }
    render(
      <Toast.Provider toastManager={manager}>
        <Toast.Viewport>
          <List />
        </Toast.Viewport>
      </Toast.Provider>,
    );
    act(() => {
      manager.add({ title: 'Saved' });
    });
    await advance(20);
    expect(find('.cck-toast__close').getAttribute('aria-label')).toBe('Close');
  });

  it('lets the own ids of the root win over the title and the description, and takes the parts again without them', async () => {
    const toast = { id: 'a', title: 'Saved', description: 'Done', open: true, limited: false };
    const view = (ids: Record<string, string | null | undefined>): ReactElement => (
      <Toast.Provider>
        <Toast.Viewport>
          <Toast.Root toast={toast} {...ids}>
            <Toast.Title />
            <Toast.Description />
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>
    );
    const { rerender } = render(view({}));
    await advance(20);
    for (const own of [undefined, 'own', '', 'changed', null]) {
      rerender(view({ 'aria-labelledby': own, 'aria-describedby': own }));
      const root = find('.cck-toast');
      expect([root.getAttribute('aria-labelledby'), root.getAttribute('aria-describedby')]).toEqual(
        own ? [own, own] : [find('.cck-toast__title').id, find('.cck-toast__description').id],
      );
    }
  });

  it('keeps the author aria-label of the close button and shows the author content', async () => {
    render(
      <Toast.Provider>
        <AddButton options={{ description: 'Hello', actionProps: { label: 'Go' } }} />
        <Toast.Viewport>
          <Toast.Root toast={{ id: 'own', description: 'Own', open: true, limited: false }}>
            <Toast.Description />
            <Toast.Close aria-label="Dismiss it">x</Toast.Close>
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    const close = document.querySelector('.cck-toast__close');
    expect(close?.getAttribute('aria-label')).toBe('Dismiss it');
    expect(close?.textContent).toBe('x');
    expect(document.querySelector('.cck-toast__title')).toBeNull();
  });

  it('shows own Title and Action content, and names the root by the own Title', async () => {
    render(
      <Toast.Provider>
        <Toast.Viewport>
          <Toast.Root toast={{ id: 'a', open: true, limited: false }}>
            <Toast.Title>Own title</Toast.Title>
            <Toast.Action>Own action</Toast.Action>
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    const root = document.querySelector('.cck-toast');
    const title = document.querySelector('.cck-toast__title');
    expect(title?.textContent).toBe('Own title');
    expect(root?.getAttribute('aria-labelledby')).toBe(title?.id);
    expect(document.querySelector('.cck-toast__action')?.textContent).toBe('Own action');
  });

  it('draws the icon first in the default layout only with an icon, and keeps it through updates', async () => {
    function Go(): ReactElement {
      const manager = Toast.useToastManager();
      return (
        <>
          <button
            type="button"
            onClick={() => {
              manager.add({ id: 'a', title: 'Saved' });
              manager.add({ id: 'b', title: 'Sent', icon: 'check' });
            }}
          >
            Go
          </button>
          <button
            type="button"
            onClick={() => {
              manager.update('a', { icon: 'info' });
              manager.update('b', { description: 'later' });
            }}
          >
            Change
          </button>
        </>
      );
    }
    render(
      <Toast.Provider>
        <Go />
        <Toast.Viewport />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    await advance(10);
    const [sent, saved] = toastElements();
    const icon = sent.querySelector('.cck-toast__icon');
    expect(icon?.tagName).toBe('SPAN');
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(sent.firstElementChild).toBe(icon);
    expect(icon?.querySelector('svg')).not.toBeNull();
    expect(saved.querySelector('.cck-toast__icon')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Change' }));
    await advance(10);
    const [sentNow, savedNow] = toastElements();
    expect(savedNow.firstElementChild?.classList.contains('cck-toast__icon')).toBe(true);
    expect(sentNow.firstElementChild?.classList.contains('cck-toast__icon')).toBe(true);
  });

  it('shows the toast icon or the own content in an own Icon, and renders nothing with neither', async () => {
    render(
      <Toast.Provider>
        <Toast.Viewport>
          <Toast.Root toast={{ id: 'a', open: true, limited: false, icon: 'check', title: 'One' }}>
            <Toast.Icon />
            <Toast.Title />
          </Toast.Root>
          <Toast.Root toast={{ id: 'b', open: true, limited: false, icon: 'check', title: 'Two' }}>
            <Toast.Icon>own</Toast.Icon>
          </Toast.Root>
          <Toast.Root toast={{ id: 'c', open: true, limited: false, title: 'Three' }}>
            <Toast.Icon />
            <Toast.Title />
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    const [a, b, c] = toastElements();
    expect(a.querySelector('.cck-toast__icon svg')).not.toBeNull();
    expect(b.querySelector('.cck-toast__icon')?.textContent).toBe('own');
    expect(b.querySelector('.cck-toast__icon svg')).toBeNull();
    expect(c.querySelector('.cck-toast__icon')).toBeNull();
  });

  it('reaches the elements with ref and render, and merges className', async () => {
    const ref = vi.fn();
    render(
      <Toast.Provider>
        <Toast.Viewport render={<section />} className="mine" ref={ref}>
          <Toast.Root toast={{ id: 'a', description: 'Hi', open: true, limited: false }}>
            <Toast.Description render={(props) => <p {...props} data-extra="1" />} />
          </Toast.Root>
        </Toast.Viewport>
      </Toast.Provider>,
    );
    await advance(10);
    const viewport = document.querySelector('.cck-toast__viewport');
    expect(viewport?.tagName).toBe('SECTION');
    expect(viewport?.className).toBe('cck-toast__viewport mine');
    expect(ref).toHaveBeenCalledWith(viewport);
    const description = document.querySelector('.cck-toast__description');
    expect(description?.tagName).toBe('P');
    expect(description?.getAttribute('data-extra')).toBe('1');
  });

  it('puts the layer with its live regions in the document before the first toast', async () => {
    render(<Example />);
    await advance(10);
    const regions = [...document.querySelectorAll('[role="status"]')];
    expect(regions.map((region) => region.getAttribute('aria-live')).sort()).toEqual(['assertive', 'polite']);
    for (const region of regions) expect(region.getAttribute('aria-atomic')).toBe('true');
    expect(document.querySelector('.cck-toast__viewport')?.hasAttribute('aria-live')).toBe(false);
    expect(toastElements()).toHaveLength(0);
  });

  it('renders the same in StrictMode', async () => {
    render(
      <StrictMode>
        <Example />
      </StrictMode>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Add' }));
    await advance(10);
    expect(toastElements()).toHaveLength(1);
    expect(document.querySelectorAll('[role="status"]')).toHaveLength(2);
  });
});

describe('Toast manager', () => {
  it('throws a CocoKits error outside a Provider', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<AddButton options={{}} />)).toThrow(
      /CocoKits: useToastManager must be used inside a <Toast.Provider>/,
    );
    error.mockRestore();
  });

  it('throws a CocoKits error for a Viewport or a part outside its parent', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Toast.Viewport />)).toThrow(/CocoKits: Toast.Viewport/);
    expect(() =>
      render(
        <Toast.Provider>
          <Toast.Title />
        </Toast.Provider>,
      ),
    ).toThrow(/CocoKits: Toast.Title must be used inside a <Toast.Root>/);
    error.mockRestore();
  });

  it('opens toasts from outside components, also those added before the Provider mounted', async () => {
    const manager = createToastManager();
    const first = manager.add({ description: 'Before mount' });
    render(
      <StrictMode>
        <Toast.Provider toastManager={manager}>
          <Toast.Viewport />
        </Toast.Provider>
      </StrictMode>,
    );
    await advance(10);
    expect(toastElements().map((element) => element.textContent)).toEqual(['Before mount']);
    act(() => {
      manager.add({ description: 'After mount' });
    });
    await advance(10);
    expect(toastElements()).toHaveLength(2);
    act(() => {
      manager.close(first);
    });
    await advance(10);
    expect(toastElements().map((element) => element.textContent)).toEqual(['After mount']);
  });

  it('keeps the timer of a toast added before the Provider mounted, under StrictMode', async () => {
    const manager = createToastManager();
    manager.add({ description: 'Before mount', duration: 1000 });
    render(
      <StrictMode>
        <Toast.Provider toastManager={manager}>
          <Toast.Viewport />
        </Toast.Provider>
      </StrictMode>,
    );
    await advance(10);
    expect(toastElements()).toHaveLength(1);
    await advance(1500);
    expect(toastElements()).toHaveLength(0);
  });

  it('stops the timers, the listeners and the drawing when the Provider unmounts', async () => {
    const manager = createToastManager();
    const onClose = vi.fn();
    manager.add({ description: 'Hello', duration: 1000, onClose });
    const keydown = vi.spyOn(document, 'removeEventListener');
    const view = render(
      <StrictMode>
        <Toast.Provider toastManager={manager}>
          <Toast.Viewport />
        </Toast.Provider>
      </StrictMode>,
    );
    await advance(10);
    keydown.mockClear();
    view.unmount();
    await advance(2000);
    expect(onClose).not.toHaveBeenCalled();
    expect(keydown).toHaveBeenCalledWith('keydown', expect.any(Function));
    expect(toastElements()).toHaveLength(0);
    expect(document.querySelector('.cck-toast__viewport')).toBeNull();
    keydown.mockRestore();
  });

  it('lists the toasts newest first and updates one in place by id', async () => {
    function List(): ReactElement {
      const manager = Toast.useToastManager();
      return (
        <>
          <button
            type="button"
            onClick={() => {
              manager.add({ id: 'a', description: 'one' });
              manager.add({ id: 'b', description: 'two' });
              manager.update('a', { description: 'changed' });
            }}
          >
            Go
          </button>
          <output>{manager.toasts.map((toast) => `${toast.id}:${toast.description ?? ''}`).join(',')}</output>
        </>
      );
    }
    render(
      <Toast.Provider>
        <List />
        <Toast.Viewport />
      </Toast.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    await advance(10);
    expect(document.querySelector('output')?.textContent).toBe('b:two,a:changed');
  });
});
