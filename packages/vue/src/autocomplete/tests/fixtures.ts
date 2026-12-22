import { screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, type Component, type VNode } from 'vue';
import { expect, vi } from 'vitest';
import {
  AutocompleteCancel,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIndicator,
  AutocompleteItemText,
  AutocompleteRoot,
} from '../index';

export { mountView, view } from '../../internal/tests/mount-helpers';

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/**
 * The browser features jsdom lacks and the overlay needs: the top layer, a modal `dialog`, `scrollIntoView` and
 * the resize observer. It also starts fake timers that follow the clock, so no test waits real time. Call it in
 * `beforeEach`; `vi.useRealTimers()`, `vi.unstubAllGlobals()` and `vi.restoreAllMocks()` in `afterEach`.
 *
 * @returns The `scrollIntoView` spy.
 */
export function stubOverlayBrowser(): ReturnType<typeof vi.fn> {
  // `Date` stays real: Vue drops an event that is older than its listener by the `Date` clock.
  vi.useFakeTimers({
    shouldAdvanceTime: true,
    toFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'requestAnimationFrame',
      'cancelAnimationFrame',
    ],
  });
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
    this.style.display = 'block';
  };
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    },
  );
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  return scrollIntoView;
}

/** Lets the portal host, the post-render effects and the animation frame settle. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 3; round += 1) {
    await nextTick();
    await vi.advanceTimersByTimeAsync(20);
  }
}

/** Resolves after the tasks queued so far. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** `AutocompleteItem` and `AutocompleteRoot` for a value that is not a string: `h()` cannot infer a generic SFC. */
export const ObjectItem = AutocompleteItem as Component;
export const ObjectRoot = AutocompleteRoot as Component;
export const ObjectInput = AutocompleteInput as Component;

/** An option with its indicator and its text; the text is the value unless given. */
export function option(value: unknown, text = String(value), props: Record<string, unknown> = {}): VNode {
  return h(ObjectItem, { value, ...props }, () => [
    h(AutocompleteItemIndicator),
    h(AutocompleteItemText, null, () => text),
  ]);
}

/** Four fruits; the second is disabled. */
export function fruits(): VNode[] {
  return [option('Apple'), option('Banana', 'Banana', { disabled: true }), option('Cherry'), option('Apricot')];
}

/** What a view can change in the parts around the options. */
export interface ViewOptions {
  /** The options; four fruits by default. */
  readonly items?: () => VNode | VNode[];
  /** Props of the `AutocompleteInput`; it is named `Fruit` unless an `aria-*` is given. */
  readonly input?: Record<string, unknown>;
  /** Leaves the input without a name of its own (a FormField names it). */
  readonly unnamed?: boolean;
  /** Props of the `AutocompleteContent`. */
  readonly content?: Record<string, unknown>;
  /** Whether to render the clear part. */
  readonly clear?: boolean;
  /** Whether to render the empty part. @defaultValue true */
  readonly empty?: boolean;
}

/** The input, the clear part and the list around the options, for an `AutocompleteRoot` to hold. */
export function autocompleteParts(options: ViewOptions = {}): VNode[] {
  const { items = fruits, input = {}, unnamed = false, content = {}, clear = false, empty = true } = options;
  const named = unnamed || Object.keys(input).some((name) => name.startsWith('aria-'));
  return [
    h(ObjectInput, named ? input : { 'aria-label': 'Fruit', ...input }),
    ...(clear ? [h(AutocompleteCancel)] : []),
    h(AutocompleteContent, content, () => [
      ...[items()].flat(),
      ...(empty ? [h(AutocompleteEmpty, null, () => 'No fruit found')] : []),
    ]),
  ];
}

/** An `AutocompleteRoot` with the parts of {@link autocompleteParts}. */
export function autocompleteRoot(rootProps: Record<string, unknown> = {}, options: ViewOptions = {}): VNode {
  return h(ObjectRoot, rootProps, () => autocompleteParts(options));
}

/** An Autocomplete with four fruits, between nothing and a button and a paragraph of the page. */
export function autocompleteView(rootProps: Record<string, unknown> = {}, options: ViewOptions = {}): () => VNode[] {
  return () => [
    autocompleteRoot(rootProps, options),
    h('button', { id: 'after' }, 'after'),
    h('p', { id: 'outside' }, 'Outside'),
  ];
}

/** A component that renders {@link autocompleteView}. */
export function component(rootProps: Record<string, unknown> = {}, options: ViewOptions = {}): Component {
  return defineComponent({ setup: () => autocompleteView(rootProps, options) });
}

/** The change events of an Autocomplete, recorded. */
export interface Recorder {
  readonly values: unknown[];
  readonly opens: boolean[];
  readonly texts: string[];
  /** Listeners for the root: pass them in the root props. */
  readonly props: Record<string, unknown>;
  /** Listeners for the input: pass them in the input props. */
  readonly input: Record<string, unknown>;
}

/** Listeners that record what the root and the input emit. */
export function record(): Recorder {
  const values: unknown[] = [];
  const opens: boolean[] = [];
  const texts: string[] = [];
  return {
    values,
    opens,
    texts,
    props: {
      'onUpdate:modelValue': (value: unknown) => values.push(value),
      'onUpdate:open': (open: boolean) => opens.push(open),
    },
    input: { 'onUpdate:modelValue': (text: string) => texts.push(text) },
  };
}

/** The input: the only combobox on the page. */
export const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('combobox');

/** The option with the accessible name. */
export const optionNamed = (name: string): HTMLElement => screen.getByRole('option', { name });

/** The names of the options the filter shows. */
export const shown = (): string[] => screen.queryAllByRole('option').map((node) => node.textContent.trim());

/** Resolves once the list is out of the document. */
export const gone = (): Promise<void> =>
  waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });

/** The text of the option the input points at with `aria-activedescendant`. */
export const active = (): string =>
  document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';
