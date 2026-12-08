import { afterEach, beforeEach, vi } from 'vitest';
import type { Presence, PresenceOptions } from '@cocokits/cdk/presence';
import { createToastStore, type ToastLayer, type ToastStore } from '../index';

/** A presence whose exit ends when the test says so (`hold`), or at once. */
export class Exits {
  hold = false;
  private readonly pending = new Map<number, () => void>();
  private count = 0;
  readonly make = (options: PresenceOptions): Presence => {
    let state: 'mounted' | 'exiting' | 'unmounted' = 'unmounted';
    const done = (): void => {
      state = 'unmounted';
      options.onStateChange('unmounted');
    };
    return {
      setOpen: (open: boolean) => {
        if (open) {
          state = 'mounted';
          return;
        }
        if (state !== 'mounted') return;
        state = 'exiting';
        if (this.hold) this.pending.set((this.count += 1), done);
        else done();
      },
      state: () => state,
      destroy: () => undefined,
    };
  };
  /** Ends every exit that is waiting. */
  finish(): void {
    for (const [key, done] of [...this.pending]) {
      this.pending.delete(key);
      done();
    }
  }
}

/** What a test gets: the store and the DOM it renders into. */
export interface Setup {
  store: ToastStore;
  exits: Exits;
  viewport: HTMLElement;
  roots: Map<string, HTMLElement>;
  layer: { check: ReturnType<typeof vi.fn>; raise: ReturnType<typeof vi.fn>; announce: ReturnType<typeof vi.fn> };
}

const created: ToastStore[] = [];

const rootMarkup = (title: string, description: string): string =>
  `<div class="cck-toast__title">${title}</div><div class="cck-toast__description">${description}</div>` +
  '<button class="cck-toast__action">Undo</button><button class="cck-toast__close">x</button>';

/** Makes a store that renders each toast as a root element in a viewport, the way an adapter does. */
export function setup(options: { duration?: number; limit?: number } = {}): Setup {
  const exits = new Exits();
  const roots = new Map<string, HTMLElement>();
  const viewport = document.createElement('div');
  viewport.tabIndex = -1;
  document.body.append(viewport);
  const layer = { check: vi.fn(), raise: vi.fn(), announce: vi.fn() };
  const fakeLayer = { check: layer.check, raise: layer.raise, announcer: { announce: layer.announce } };
  const render = (): void => {
    const list = store.list();
    for (const toast of list) {
      let root = roots.get(toast.id);
      if (!root) {
        root = document.createElement('div');
        root.className = 'cck-toast';
        root.tabIndex = 0;
        root.innerHTML = rootMarkup(toast.title ?? '', toast.description ?? '');
        roots.set(toast.id, root);
        viewport.append(root);
      }
      const title = root.querySelector('.cck-toast__title');
      const description = root.querySelector('.cck-toast__description');
      if (title) title.textContent = toast.title ?? '';
      if (description) description.textContent = toast.description ?? '';
      root.toggleAttribute('hidden', toast.limited);
      root.toggleAttribute('inert', toast.limited);
    }
    for (const [id, root] of [...roots]) {
      if (list.some((toast) => toast.id === id)) continue;
      root.remove();
      roots.delete(id);
    }
  };
  const store = createToastStore({
    ...options,
    getElement: (id) => roots.get(id) ?? null,
    getLayer: () => fakeLayer as unknown as ToastLayer,
    // The adapters render when the list changes; the test renders, then runs the callback.
    afterRender: (run) => {
      render();
      run();
    },
    createPresence: exits.make,
  });
  created.push(store);
  store.subscribe(render);
  return { store, exits, viewport, roots, layer };
}

/** Fake timers for every test of the file, and a clean document and no listener left behind after it. */
export function useStoreHooks(): void {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    for (const toast of created.splice(0)) toast.destroy();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });
}

/** The ids of every toast, newest first. */
export const ids = (store: ToastStore): string[] => store.list().map((toast) => toast.id);

/** The ids of the open toasts, newest first. */
export const openIds = (store: ToastStore): string[] =>
  store
    .list()
    .filter((toast) => toast.open)
    .map((toast) => toast.id);

/** Reads an element the test knows exists. */
export function need<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Missing element');
  return value;
}
