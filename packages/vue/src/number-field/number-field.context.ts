import { inject, provide, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import type { NumberFieldDirection, NumberFieldEdit, NumberFieldParts } from '@cocokits/machines/number-field';

/** What the root gives its input and its buttons. Not exported from the entry point. */
export interface NumberFieldContextValue {
  /** The props of every part, from the machine. */
  readonly parts: ComputedRef<NumberFieldParts>;
  /** The native input; `null` until it mounts. The input part sets it. */
  readonly input: ShallowRef<HTMLInputElement | null>;
  /** What the input shows: the typed text, else the formatted number. */
  readonly text: ComputedRef<string>;
  /** The typing filter: whether an edit may enter the input. */
  readonly isEditAllowed: (edit: NumberFieldEdit) => boolean;
  /** The user typed: the text now in the input. */
  readonly onType: (text: string) => void;
  /** The input got focus. */
  readonly onFocus: () => void;
  /** The input lost focus: commit, then the field is touched. */
  readonly onBlur: (event: FocusEvent) => void;
  /** A key in the input: arrows, Page, Home and End step; Enter commits. */
  readonly onKeydown: (event: KeyboardEvent) => void;
  /** One step of a button: commits the typed text, then adds or subtracts. Returns whether the number moved. */
  readonly step: (direction: NumberFieldDirection, event: Event) => boolean;
  /** Moves the focus to the input. */
  readonly focusInput: () => void;
}

const KEY: InjectionKey<NumberFieldContextValue> = Symbol('cck-number-field');

/** Provides the context of a root to its parts. @internal */
export function provideNumberFieldContext(value: NumberFieldContextValue): void {
  provide(KEY, value);
}

/**
 * Reads the context of the root.
 *
 * @internal
 * @param part - The part that asks, for the error message.
 * @returns The context.
 * @throws When the part is not inside a `NumberFieldRoot`.
 */
export function useNumberFieldContext(part: string): NumberFieldContextValue {
  const context = inject(KEY, undefined);
  if (context === undefined) throw new Error(`CocoKits: <${part}> must be placed within <NumberFieldRoot>.`);
  return context;
}
