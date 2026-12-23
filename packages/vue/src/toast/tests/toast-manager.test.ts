// @vitest-environment jsdom
import { render } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import {
  createToastManager,
  ToastAction,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
  useToastManager,
} from '../index';
import { flush, mountView, resetToastBrowser, roots, stack, stubToastBrowser, type Handle } from './fixtures';

beforeEach(() => {
  stubToastBrowser();
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(resetToastBrowser);

describe('useToastManager and createToastManager', () => {
  it('throws a CocoKits error outside a Provider', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const Bad = defineComponent({
      setup() {
        useToastManager();
        return () => null;
      },
    });
    expect(() => render(Bad)).toThrow(/CocoKits: useToastManager\(\) must be used inside <ToastProvider>/);
    error.mockRestore();
  });

  it.each([
    {
      env: 'development',
      logged: ['CocoKits: <ToastProvider toastManager> needs a manager made by createToastManager().'],
    },
    { env: 'production', logged: [] },
  ])('reports a manager not made by createToastManager() in $env only', async ({ env, logged }) => {
    vi.stubEnv('NODE_ENV', env);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const noop = (): void => undefined;
    stack({} as Handle, { provider: { toastManager: { add: () => 'a', update: noop, close: noop } } });
    await flush(20);
    expect(error.mock.calls.map(([message]) => String(message))).toEqual(logged);
    vi.unstubAllEnvs();
  });

  it('throws a CocoKits error for a Viewport, Root or part outside its parent', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(defineComponent({ render: () => h(ToastViewport) }))).toThrow(
      /CocoKits: <ToastViewport> must be used inside <ToastProvider>/,
    );
    expect(() =>
      render(
        defineComponent({
          render: () => h(ToastProvider, null, () => h(ToastRoot, { toast: { id: 'a', open: true, limited: false } })),
        }),
      ),
    ).toThrow(/CocoKits: <ToastRoot> must be used inside <ToastViewport>/);
    expect(() => render(defineComponent({ render: () => h(ToastProvider, null, () => h(ToastTitle)) }))).toThrow(
      /CocoKits: <ToastTitle> must be used inside <ToastRoot>/,
    );
    error.mockRestore();
  });

  it('shows the toasts a manager added before the Provider mounted, and then adds from outside', async () => {
    const manager = createToastManager();
    manager.add({ id: 'early', description: 'Early', duration: 0 });
    mountView(() => [h(ToastProvider, { toastManager: manager }, () => h(ToastViewport))]);
    await flush(20);
    expect(roots().map((root) => root.querySelector('.cck-toast__description')?.textContent)).toEqual(['Early']);
    manager.add({ id: 'late', description: 'Late', duration: 0 });
    manager.update('early', { description: 'Changed' });
    await flush(20);
    expect(roots().map((root) => root.querySelector('.cck-toast__description')?.textContent)).toEqual([
      'Late',
      'Changed',
    ]);
    manager.close();
    await flush(20);
    expect(roots()).toHaveLength(0);
  });

  it('lists the toasts newest first, with open and limited, and an id of a closing toast leaves after removal', async () => {
    const handle = {} as Handle;
    stack(handle, { provider: { limit: 1 } });
    await flush(20);
    handle.manager.add({ id: 'a', description: 'A', duration: 0 });
    handle.manager.add({ id: 'b', description: 'B', duration: 0 });
    await flush(20);
    expect(roots().map((root) => root.hasAttribute('data-limited'))).toEqual([false, true]);
    handle.manager.close('b');
    await flush(20);
    expect(roots().map((root) => root.hasAttribute('data-limited'))).toEqual([false]);
  });

  it('returns the id, generated when none is given', async () => {
    const handle = {} as Handle;
    stack(handle);
    await flush(20);
    expect(handle.manager.add({ description: 'x', duration: 0 })).toMatch(/^cck-toast-/);
    expect(handle.manager.add({ id: 'mine', description: 'y', duration: 0 })).toBe('mine');
  });
});

describe('Toast parts as and asChild', () => {
  it('renders the Action as another tag with the button role and a tab stop', async () => {
    const handle = {} as Handle;
    stack(handle, {
      content: () => [
        h(
          defineComponent({
            setup() {
              const { toasts } = useToastManager();
              return () =>
                toasts.value.map((toast) => h(ToastRoot, { key: toast.id, toast }, () => h(ToastAction, { as: 'a' })));
            },
          }),
        ),
      ],
    });
    await flush(20);
    handle.manager.add({ id: 'a', description: 'x', duration: 0, actionProps: { label: 'Undo' } });
    await flush(20);
    const action = roots()[0].querySelector('.cck-toast__action');
    expect(action?.localName).toBe('a');
    expect(action?.getAttribute('role')).toBe('button');
    expect(action?.getAttribute('tabindex')).toBe('0');
    expect(action?.hasAttribute('type')).toBe(false);
  });
});

describe('Toast Provider unmount', () => {
  it('removes the layer and its live regions from the page', async () => {
    const handle = {} as Handle;
    const view = stack(handle);
    await flush(20);
    handle.manager.add({ id: 'a', description: 'x', duration: 0 });
    await flush(20);
    expect(document.querySelector('[popover]')).not.toBeNull();
    view.unmount();
    await flush(20);
    expect(document.querySelector('[popover]')).toBeNull();
    expect(document.querySelector('[role="status"]')).toBeNull();
  });
});
