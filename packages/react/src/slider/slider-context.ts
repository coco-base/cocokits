'use client';

import { createContext, useContext, type Context, type RefObject } from 'react';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import type {
  SliderEvent,
  SliderGesture,
  SliderProps,
  SliderThumbIndex,
  SliderTransition,
} from '@cocokits/machines/slider';
import type { SliderState } from './slider.types';

/** What the Root gives its parts. */
export interface SliderContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: SliderProps;
  /** What the enclosing FormField gives the Slider, for the ids. */
  readonly field: FormFieldControlContext | undefined;
  /** Runs the machine on an event, does what it asks and returns the transition. */
  readonly dispatch: (event: SliderEvent) => SliderTransition;
  /** The state for the function form of `render`. */
  readonly partState: SliderState;
  /** The pointer drag in progress, read by the pointer handlers of the Track. */
  readonly gesture: RefObject<SliderGesture | null>;
  /** Remembers the native input of a place, or forgets it with `null`. A Thumb calls it from its ref. */
  readonly setInput: (index: SliderThumbIndex, node: HTMLInputElement | null) => void;
  /**
   * Counts a Thumb and remembers the `id` its author wrote, so the Value and the field's Label can name that input;
   * returns the function that removes it.
   */
  readonly registerThumb: (index: SliderThumbIndex, id: string | undefined) => () => void;
}

/** The context of the Root. */
export const SliderContext: Context<SliderContextValue | null> = createContext<SliderContextValue | null>(null);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `Slider.Thumb`.
 * @returns The context.
 * @throws When the part is not inside a `Slider.Root`.
 */
export function useSliderContext(part: string): SliderContextValue {
  const context = useContext(SliderContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <Slider.Root>.`);
  return context;
}
