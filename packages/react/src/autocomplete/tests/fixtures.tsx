import { screen, waitFor } from '@testing-library/react';
import { StrictMode, type ReactElement, type ReactNode } from 'react';
import { expect, vi } from 'vitest';
import { Autocomplete } from '../index';
import type {
  AutocompleteContentProps,
  AutocompleteInputProps,
  AutocompleteItemProps,
} from '../autocomplete-parts.types';
import type { AutocompleteRootProps } from '../autocomplete.types';

/**
 * jsdom has no top layer, no modal `dialog` and no `scrollIntoView`: emulate `:modal` (a dialog with `data-modal`),
 * `showPopover` (the portal host), `showModal` and `close` of a dialog, and `scrollIntoView`. Call it in `beforeEach`;
 * `vi.restoreAllMocks()` in `afterEach` undoes the spy.
 *
 * @returns The `scrollIntoView` spy.
 */
export function stubTopLayer(): ReturnType<typeof vi.fn> {
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    if (!this.hasAttribute('open')) return;
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
  const scrollIntoView = vi.fn();
  Element.prototype.scrollIntoView = scrollIntoView;
  return scrollIntoView;
}

/** Props of {@link Fruits}: the Root props and what the parts add. */
export type FruitsProps<T, M extends boolean> = AutocompleteRootProps<T, M, boolean> & {
  /** The `aria-label` of the input; `null` leaves the input unnamed. @defaultValue 'Fruit' */
  readonly label?: string | null;
  /** More props for the input. */
  readonly inputProps?: AutocompleteInputProps;
  /** More props for the list. */
  readonly contentProps?: AutocompleteContentProps;
  /** Whether to render the clear part. @defaultValue false */
  readonly clear?: boolean;
};

/** An Autocomplete made of the usual parts: an input, an optional clear part and a list of the children. */
export function Fruits<T = string, M extends boolean = false>({
  label = 'Fruit',
  inputProps,
  contentProps,
  clear = false,
  children,
  ...root
}: FruitsProps<T, M>): ReactElement {
  return (
    <Autocomplete.Root<T, M> {...root}>
      <Autocomplete.Input {...(label === null ? {} : { 'aria-label': label })} {...inputProps} />
      {clear && <Autocomplete.Clear />}
      <Autocomplete.Content {...contentProps}>{children}</Autocomplete.Content>
    </Autocomplete.Root>
  );
}

/** An option with its indicator and text. */
export function Opt<T = string>({
  children,
  ...props
}: AutocompleteItemProps<T> & { readonly children?: ReactNode }): ReactElement {
  return (
    <Autocomplete.Item<T> {...props}>
      <Autocomplete.ItemIndicator />
      <Autocomplete.ItemText>{children}</Autocomplete.ItemText>
    </Autocomplete.Item>
  );
}

/** An Autocomplete with four fruits (the second is disabled) and an empty part, between a button and a paragraph. */
export function Example(
  props: Partial<AutocompleteRootProps<string, boolean, boolean>> & {
    readonly clear?: boolean;
    readonly empty?: boolean;
  },
): ReactElement {
  const { clear = false, empty = true, ...root } = props;
  return (
    <StrictMode>
      <Fruits clear={clear} {...(root as AutocompleteRootProps)}>
        <Opt value="Apple">Apple</Opt>
        <Opt value="Banana" disabled>
          Banana
        </Opt>
        <Opt value="Cherry">Cherry</Opt>
        <Opt value="Apricot">Apricot</Opt>
        {empty && <Autocomplete.Empty>No fruit found</Autocomplete.Empty>}
      </Fruits>
      <button id="after">After</button>
      <p id="outside">Outside</p>
    </StrictMode>
  );
}

/** The arguments of a value callback: the new value and the details. */
type ChangeCall = [unknown, { reason: string; event: Event | null }];

/** The `[value, reason]` pairs a value callback was called with. */
export const reasonsOf = (callback: ReturnType<typeof vi.fn>): [unknown, string][] =>
  (callback.mock.calls as ChangeCall[]).map(([value, details]) => [value, details.reason]);

/** Returns the value, or fails the test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected a value.');
  return value;
}

/** The input: the only combobox on the page. */
export const input = (): HTMLInputElement => screen.getByRole('combobox');

/** The option with the accessible name. */
export const option = (name: string): HTMLElement => screen.getByRole('option', { name });

/** The names of the options the filter shows. */
export const shown = (): string[] => screen.queryAllByRole('option').map((item) => item.textContent.trim());

/** Resolves once the list is out of the document. */
export const gone = (): Promise<void> =>
  waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });

/** The text of the option the input points at with `aria-activedescendant`. */
export const active = (): string =>
  document.getElementById(input().getAttribute('aria-activedescendant') ?? '')?.textContent.trim() ?? '';

/** Resolves after the tasks queued so far. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));
