import { inject, type ComputedRef, type InjectionKey, type Ref } from 'vue';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import type {
  SliderEvent,
  SliderGesture,
  SliderOrientation,
  SliderProps,
  SliderThumbIndex,
  SliderTransition,
} from '@cocokits/machines/slider';

/** What a thumb tells its Root, read when the Root needs it, so a change follows. */
export type SliderThumbGetter = () => { readonly index: SliderThumbIndex; readonly id: string | undefined };

/** What a SliderRoot gives its parts. */
export interface SliderContextValue {
  /** The machine state; each part computes its own props from it. */
  readonly state: ComputedRef<SliderProps>;
  /** What the enclosing FormField gives the Slider, for the ids. */
  readonly field: ComputedRef<FormFieldControlContext | undefined>;
  /** Runs the machine on an event, does what it asks and returns the transition. */
  readonly dispatch: (event: SliderEvent) => SliderTransition;
  /** The pointer drag in progress, read by the pointer handlers of the track. */
  readonly gesture: Readonly<Ref<SliderGesture | null>>;
  /** The orientation. */
  readonly orientation: ComputedRef<SliderOrientation>;
  /** Remembers the native input of a place, or forgets it with `null`. A thumb calls it from its ref. */
  readonly setInput: (index: SliderThumbIndex, node: HTMLInputElement | null) => void;
  /** Counts a thumb and learns its place and `id`; returns the function that removes it. */
  readonly registerThumb: (thumb: SliderThumbGetter) => () => void;
}

/** Injection key of the slider context. Not exported from any entry point. */
export const SLIDER_KEY: InjectionKey<SliderContextValue> = Symbol('cck-slider');

/**
 * The context of the nearest SliderRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a SliderRoot.
 */
export function useSliderContext(part: string): SliderContextValue {
  const context = inject(SLIDER_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <SliderRoot>.`);
  return context;
}
