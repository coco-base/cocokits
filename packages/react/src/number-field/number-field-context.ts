'use client';

import { createContext, useContext, type Context, type RefObject } from 'react';
import type {
  NumberFieldDirection,
  NumberFieldEdit,
  NumberFieldParts,
  numberFieldAnatomy,
} from '@cocokits/machines/number-field';
import type { ThemeAttrsByPart } from '@cocokits/shared';

/** What the Root gives its input and its buttons. */
export interface NumberFieldContextValue {
  /** The props of every part, from the machine. */
  readonly parts: NumberFieldParts;
  /** The theme attributes of every part. */
  readonly theme: ThemeAttrsByPart<typeof numberFieldAnatomy>;
  /** The input element, `null` until it is attached. */
  readonly inputRef: RefObject<HTMLInputElement | null>;
  /** What the input shows: the typed text, else the formatted number. */
  readonly text: string;
  /** The typing filter: whether an edit may enter the input. */
  readonly isEditAllowed: (edit: NumberFieldEdit) => boolean;
  /** The input received a change: the user typed. */
  readonly onType: (text: string) => void;
  /** The input got focus. */
  readonly onInputFocus: () => void;
  /** The input lost focus: commit, then the field is touched. */
  readonly onInputBlur: (event: Event) => void;
  /** A key in the input; arrows, Page, Home, End step and Enter commits. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
  /**
   * One step of a button: commits the typed text, then adds or subtracts.
   *
   * @returns Whether the number moved; `false` stops a held button.
   */
  readonly step: (direction: NumberFieldDirection, event: Event) => boolean;
  /** Moves the focus to the input. */
  readonly focusInput: () => void;
}

/** The context of the Root. */
export const NumberFieldContext: Context<NumberFieldContextValue | null> =
  createContext<NumberFieldContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `NumberField.Input`.
 * @returns The context.
 * @throws When the part is not inside a `NumberField.Root`.
 */
export function useNumberFieldContext(part: string): NumberFieldContextValue {
  const context = useContext(NumberFieldContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <NumberField.Root>.`);
  return context;
}
