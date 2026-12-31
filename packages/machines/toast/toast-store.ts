import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { createPresence, type Presence } from '@cocokits/cdk/presence';
import { containsDeep } from '@cocokits/utils';
import { toastDefaultHotkey, toastDefaults, toastModifierNames } from './toast';
import { toastAnatomy } from './toast.anatomy';
import type { ToastLayer } from './toast-layer';
import { watchPageActivity } from './toast-page-activity';
import type { ToastEvent, ToastManager, ToastManagerLink, ToastObject, ToastUpdateOptions } from './toast.types';

const MODIFIERS: ReadonlySet<string> = new Set(Object.keys(toastModifierNames));

let idCounter = 0;
/** A client-only id: nothing of a toast is rendered on the server, so it never has to match one. */
const nextId = (): string => {
  idCounter += 1;
  return `${toastAnatomy.classes.root}-${String(idCounter)}`;
};
const isServer = (): boolean => typeof document === 'undefined';

/** Options of {@link createToastStore}. */
export interface ToastStoreOptions {
  /**
   * How long a toast stays, in milliseconds, when it sets no `duration`. `0` keeps it. A number below 0 works like `0`.
   *
   * @defaultValue 5000
   */
  readonly duration?: number | undefined;
  /** How many toasts are shown; the oldest ones over it are limited. @defaultValue 3 */
  readonly limit?: number | undefined;
  /** Returns the root element of a toast, or `null` when it is not rendered; the exit animation and the focus rule read it. */
  readonly getElement?: ((id: string) => HTMLElement | null) | undefined;
  /** Returns the layer, or `null` before the component mounted. Then no live region speaks. */
  readonly getLayer?: (() => ToastLayer | null) | undefined;
  /**
   * Runs a callback once the framework has put a change in the DOM. An adapter passes its own hook
   * when its rendering runs later than the microtasks.
   * @defaultValue a macrotask (`setTimeout` 0)
   */
  readonly afterRender?: ((run: () => void) => void) | undefined;
  /** Makes the presence of a toast; a test passes a fake. @defaultValue `createPresence` of the cdk */
  readonly createPresence?: typeof createPresence | undefined;
}

/** A store of toasts: the list, the timers, the limit, the focus rule and the viewport wiring. */
export interface ToastStore extends ToastManager {
  /** The toasts, newest first. The array is the same object until a toast changes, so a framework can compare it. */
  list(): readonly ToastObject[];
  /**
   * Calls the listener after every change of the list.
   *
   * @param listener - What to call.
   * @returns A function that stops it.
   */
  subscribe(listener: () => void): () => void;
  /**
   * Sets the defaults when the author's props change.
   *
   * @param options - The new `duration` and `limit`; one you leave out stays.
   */
  configure(options: { readonly duration?: number | undefined; readonly limit?: number | undefined }): void;
  /**
   * Handles an event of a part.
   *
   * @param id - The id of the toast.
   * @param event - The event from `getToastProps`.
   */
  send(id: string, event: ToastEvent): void;
  /**
   * Wires the viewport: the pointer and focus inside it, a hidden page and a window without focus stop every timer, the hotkey moves focus to it, and focus
   * that leaves the toasts is returned. Call it in the browser, once the viewport is rendered.
   *
   * @param viewport - The viewport element.
   * @param getHotkey - Returns the keys that must all hold to move focus; `[]` turns the hotkey off. @defaultValue ['F8']
   * @returns A function that removes the listeners.
   */
  connectViewport(viewport: HTMLElement, getHotkey?: () => readonly string[]): () => void;
  /** Stops every timer and listener and drops the toasts without calling a callback. */
  destroy(): void;
}

interface Entry {
  toast: ToastObject;
  remaining: number;
  startedAt: number;
  timer: ReturnType<typeof setTimeout> | null;
  presence: Presence | null;
  announced: string | null;
}

/** Whether every entry of `hotkey` holds: a `KeyboardEvent.code`, or the name of a modifier property. */
function matchesHotkey(event: KeyboardEvent, hotkey: readonly string[]): boolean {
  return (
    hotkey.length > 0 &&
    hotkey.every((key) =>
      MODIFIERS.has(key) ? event[key as 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'] : event.code === key,
    )
  );
}

/** The text of a toast that a screen reader says: its own text without the action, close and icon parts. */
function collectText(node: Node, out: string[]): void {
  const { action, close, icon } = toastAnatomy.classes;
  for (const child of node.childNodes) {
    if (child.nodeType === 3) {
      const text = (child.textContent ?? '').trim();
      if (text) out.push(text);
    } else if (child.nodeType === 1) {
      const element = child as Element;
      const skipped = [action, close, icon].some((name) => element.classList.contains(name));
      if (!skipped) collectText(element, out);
    }
  }
}

function merge(toast: ToastObject, options: ToastUpdateOptions): ToastObject {
  const next: Record<string, unknown> = { ...toast };
  for (const [key, value] of Object.entries(options)) if (value !== undefined) next[key] = value;
  return next as unknown as ToastObject;
}

/**
 * Makes the store of one toast stack. Framework-free; an adapter holds one per stack and re-renders from `list()`.
 *
 * @remarks
 * The timer of a toast runs only while it is open, not limited, has a `duration` above 0, the pointer is not over
 * the viewport, focus is not inside it, the page is visible and the window has focus (once the viewport is connected). A stopped timer keeps its remaining time. On the server `add` keeps
 * nothing. The hotkey holds when every entry is a `KeyboardEvent.code` or the name of a modifier property that is set.
 *
 * @param options - The defaults and the hooks into the DOM.
 * @returns The store. Call `destroy()` when the stack goes away.
 * @example
 * const store = createToastStore({ duration: 3000 });
 * const id = store.add({ description: 'Saved' });
 * store.close(id);
 */
export function createToastStore(options: ToastStoreOptions = {}): ToastStore {
  let duration = options.duration ?? toastDefaults.duration;
  let limit = options.limit ?? toastDefaults.limit;
  const getElement = options.getElement ?? ((): null => null);
  const getLayer = options.getLayer ?? ((): null => null);
  const afterRender = options.afterRender ?? ((run: () => void): void => void setTimeout(run, 0));
  const makePresence = options.createPresence ?? createPresence;
  const listeners = new Set<() => void>();
  let entries: Entry[] = [];
  let snapshot: readonly ToastObject[] = [];
  let pointerInside = false;
  let focusInside = false;
  let pageActive = true;
  let viewportElement: HTMLElement | null = null;
  let remembered: Element | null = null;
  let disconnectViewport: (() => void) | null = null;

  const find = (id: string): Entry | undefined => entries.find((entry) => entry.toast.id === id);
  const durationOf = (entry: Entry): number => entry.toast.duration ?? duration;
  const hasOpen = (): boolean => entries.some((entry) => entry.toast.open);

  const stopTimer = (entry: Entry): void => {
    if (entry.timer === null) return;
    clearTimeout(entry.timer);
    entry.timer = null;
    entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.startedAt));
  };
  const restartTimer = (entry: Entry): void => {
    stopTimer(entry);
    entry.remaining = durationOf(entry);
  };
  const shouldRun = (entry: Entry): boolean =>
    entry.toast.open && !entry.toast.limited && durationOf(entry) > 0 && !pointerInside && !focusInside && pageActive;
  const syncTimers = (): void => {
    for (const entry of entries) {
      if (shouldRun(entry) && entry.timer === null) {
        entry.startedAt = Date.now();
        entry.timer = setTimeout(() => {
          entry.timer = null;
          entry.remaining = 0;
          closeEntry(entry);
        }, entry.remaining);
      } else if (!shouldRun(entry)) stopTimer(entry);
    }
  };

  /** Marks the oldest open toasts over the limit; returns the entries that became limited now. */
  const applyLimit = (): Entry[] => {
    const became: Entry[] = [];
    let rank = 0;
    for (const entry of entries) {
      const limited = entry.toast.open && rank >= limit;
      if (entry.toast.open) rank += 1;
      if (entry.toast.limited === limited) continue;
      entry.toast = { ...entry.toast, limited };
      if (limited) became.push(entry);
    }
    return became;
  };

  /**
   * When `holder` (a toast that goes away or becomes limited) holds focus, moves focus once the DOM changed:
   * to the next shown toast in list order from `from`, else the previous one, else the remembered element, else the viewport.
   * Focus that is not lost by then stays where the user put it.
   */
  const moveFocusAway = (holder: HTMLElement | null, from: number): void => {
    if (!holder) return;
    const doc = holder.ownerDocument;
    const active = deepActiveElement(doc);
    if (!active || !containsDeep(holder, active)) return;
    const shown = (list: readonly Entry[]): Entry[] => list.filter((e) => e.toast.open && !e.toast.limited);
    const next = shown(entries.slice(from))[0] ?? shown(entries.slice(0, from)).at(-1);
    const targetId = next?.toast.id;
    afterRender(() => {
      const current = deepActiveElement(doc);
      const lost = !current || current === doc.body || !current.isConnected || containsDeep(holder, current);
      if (!lost) return;
      const resolve = (): HTMLElement | null => {
        const root = targetId === undefined ? null : getElement(targetId);
        const back = remembered?.isConnected && !remembered.closest('[inert]') ? remembered : viewportElement;
        return (root ?? back) as HTMLElement | null;
      };
      // The toast can go when the user is in the page around the frame: the move may wait, so it looks again.
      moveFocusInFrame(resolve(), () => {
        const target = resolve();
        // Back to where the user was: the page stays where it is. A toast or the viewport comes into view.
        target?.focus({ preventScroll: target === remembered });
      });
    });
  };

  const settle = (removed?: { readonly element: HTMLElement | null; readonly index: number }): void => {
    const became = applyLimit();
    snapshot = entries.map((entry) => entry.toast);
    for (const entry of became) moveFocusAway(getElement(entry.toast.id), entries.indexOf(entry) + 1);
    if (removed) moveFocusAway(removed.element, removed.index);
    syncTimers();
    listeners.forEach((listener) => {
      listener();
    });
  };

  const finalize = (entry: Entry): void => {
    const index = entries.indexOf(entry);
    if (index < 0) return;
    const element = getElement(entry.toast.id);
    entries.splice(index, 1);
    stopTimer(entry);
    entry.presence?.destroy();
    settle({ element, index });
    entry.toast.onRemove?.();
  };

  function closeEntry(entry: Entry): void {
    if (!entry.toast.open) return;
    stopTimer(entry);
    entry.toast = { ...entry.toast, open: false, limited: false };
    settle();
    entry.toast.onClose?.();
    // The closed state must be rendered before the exit animation is read.
    afterRender(() => {
      if (entries.includes(entry)) entry.presence?.setOpen(false);
    });
  }

  const scheduleAnnounce = (entry: Entry): void => {
    afterRender(() => {
      const layer = getLayer();
      const element = getElement(entry.toast.id);
      if (!layer || !element || !entries.includes(entry) || !entry.toast.open) return;
      const parts: string[] = [];
      collectText(element, parts);
      if (entry.toast.actionProps?.altText) parts.push(entry.toast.actionProps.altText);
      const text = parts.join(' ');
      if (!text || text === entry.announced) return;
      entry.announced = text;
      layer.announcer.announce(text, entry.toast.priority ?? 'low');
    });
  };

  const change = (entry: Entry, fields: ToastUpdateOptions, restart: boolean): void => {
    entry.toast = merge(entry.toast, fields);
    if (restart) restartTimer(entry);
    settle();
    scheduleAnnounce(entry);
  };

  const store: ToastStore = {
    list: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    configure(next) {
      duration = next.duration ?? duration;
      limit = next.limit ?? limit;
      settle();
    },
    add(addOptions) {
      const id = addOptions.id ?? nextId();
      if (isServer()) return id;
      const layer = getLayer();
      layer?.check();
      layer?.raise();
      const existing = find(id);
      if (existing?.toast.open) {
        change(existing, addOptions, true);
        return id;
      }
      if (existing) finalize(existing);
      const toast: ToastObject = { ...addOptions, id, open: true, limited: false };
      const entry: Entry = { toast, remaining: 0, startedAt: 0, timer: null, presence: null, announced: null };
      entry.remaining = durationOf(entry);
      entry.presence = makePresence({
        getElement: () => getElement(id),
        onStateChange: (state) => {
          if (state === 'unmounted') finalize(entry);
        },
      });
      entry.presence.setOpen(true);
      entries = [entry, ...entries];
      settle();
      scheduleAnnounce(entry);
      return id;
    },
    update(id, updateOptions) {
      const entry = find(id);
      if (!entry?.toast.open) return;
      getLayer()?.check();
      change(entry, updateOptions, updateOptions.duration !== undefined);
    },
    close(id) {
      if (id !== undefined) {
        const entry = find(id);
        if (entry) closeEntry(entry);
        return;
      }
      for (const entry of [...entries]) closeEntry(entry);
    },
    send(id, event) {
      const entry = find(id);
      if (!entry) return;
      if (event.type === 'ACTION.CLICK') entry.toast.actionProps?.onClick?.();
      closeEntry(entry);
    },
    connectViewport(viewport, getHotkey = () => toastDefaultHotkey) {
      disconnectViewport?.();
      const doc = viewport.ownerDocument;
      viewportElement = viewport;
      const setPointer = (inside: boolean) => () => {
        pointerInside = inside;
        syncTimers();
      };
      const enter = setPointer(true);
      const leave = setPointer(false);
      const onFocusIn = (event: FocusEvent): void => {
        const related = event.relatedTarget as Element | null;
        if (related && !viewport.contains(related)) remembered = related;
        focusInside = true;
        syncTimers();
      };
      const onFocusOut = (event: FocusEvent): void => {
        const related = event.relatedTarget as Node | null;
        if (related && viewport.contains(related)) return;
        // Focus that moved to another element has left for good; a lost focus (null) may come back by the rule.
        if (related) remembered = null;
        focusInside = false;
        syncTimers();
      };
      const onKeyDown = (event: KeyboardEvent): void => {
        if (event.defaultPrevented || event.isComposing || !hasOpen() || !matchesHotkey(event, getHotkey())) return;
        event.preventDefault();
        const active = deepActiveElement(doc);
        if (active && viewport.contains(active)) return;
        remembered = active;
        viewport.focus();
      };
      const stopWatch = watchPageActivity(doc, (active) => {
        pageActive = active;
        syncTimers();
      });
      viewport.addEventListener('pointerenter', enter);
      viewport.addEventListener('pointerleave', leave);
      viewport.addEventListener('focusin', onFocusIn);
      viewport.addEventListener('focusout', onFocusOut);
      doc.addEventListener('keydown', onKeyDown);
      const disconnect = (): void => {
        viewport.removeEventListener('pointerenter', enter);
        viewport.removeEventListener('pointerleave', leave);
        viewport.removeEventListener('focusin', onFocusIn);
        viewport.removeEventListener('focusout', onFocusOut);
        doc.removeEventListener('keydown', onKeyDown);
        stopWatch();
        pageActive = true;
        if (viewportElement === viewport) viewportElement = null;
        pointerInside = false;
        focusInside = false;
        disconnectViewport = null;
        syncTimers();
      };
      disconnectViewport = disconnect;
      return disconnect;
    },
    destroy() {
      disconnectViewport?.();
      for (const entry of entries) {
        stopTimer(entry);
        entry.presence?.destroy();
      }
      entries = [];
      snapshot = [];
      listeners.clear();
    },
  };
  return store;
}

/**
 * Makes a manager that works before a store exists: a global one for code outside components. Calls made before
 * `attach` are kept and replayed in order; on the server it keeps nothing.
 *
 * @returns The manager. A Provider connects it with `attach`.
 * @example
 * const manager = createToastManager();
 * manager.add({ description: 'Hello' });
 * manager.attach(store);
 */
export function createToastManager(): ToastManagerLink {
  let target: ToastManager | null = null;
  const queue: ((manager: ToastManager) => void)[] = [];
  const call = (run: (manager: ToastManager) => void): void => {
    if (target) run(target);
    else if (!isServer()) queue.push(run);
  };
  return {
    add(addOptions) {
      const id = addOptions.id ?? nextId();
      call((manager) => manager.add({ ...addOptions, id }));
      return id;
    },
    update(id, updateOptions) {
      call((manager) => {
        manager.update(id, updateOptions);
      });
    },
    close(id) {
      call((manager) => {
        manager.close(id);
      });
    },
    attach(next) {
      target = next;
      for (const run of queue.splice(0)) run(next);
      return () => {
        if (target === next) target = null;
      };
    },
  };
}
