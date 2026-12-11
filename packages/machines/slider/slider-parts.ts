import { dataAttr } from '@cocokits/utils';
import type { FormFieldControlContext, FormFieldControlRootProps } from '../form-field';
import { getSliderKeyBinding } from './slider-keys';
import type { ResolvedSlider } from './slider-state';
import type {
  SliderEvent,
  SliderInputProps,
  SliderIssue,
  SliderLabels,
  SliderProps,
  SliderRootProps,
  SliderThumbAuthor,
  SliderThumbIndex,
} from './slider.types';

/** `''` counts as not set, as everywhere in the form controls. */
export const nonEmpty = (value: string | undefined): string | undefined => (value === '' ? undefined : value);

/**
 * The ids of the inputs. The first takes the thumb's own id, else the author's id of the Slider, else (one thumb)
 * the control id of the field, else one derived from the base id; the second takes its own or a derived one.
 *
 * @param state - The author's props.
 * @param count - The number of thumbs.
 * @param field - What the enclosing FormField gives the Slider.
 * @returns One id per thumb.
 */
export function getSliderInputIds(
  state: SliderProps,
  count: 1 | 2,
  field: FormFieldControlContext | undefined,
): readonly string[] {
  const first =
    nonEmpty(state.thumbs?.[0]?.id) ??
    nonEmpty(state.id) ??
    (count === 1 ? field?.ids?.control : undefined) ??
    `${state.baseId}-input-0`;
  return count === 1 ? [first] : [first, nonEmpty(state.thumbs?.[1]?.id) ?? `${state.baseId}-input-1`];
}

/**
 * The name of one input. A range names each thumb with its own name, else `labels.minimum` or `labels.maximum`.
 * One thumb takes its own name, else the name of the Slider.
 *
 * @param state - The author's props.
 * @param index - The thumb.
 * @param count - The number of thumbs.
 * @param labels - The texts.
 * @returns `aria-label` and `aria-labelledby` of the input.
 */
export function getSliderInputNaming(
  state: SliderProps,
  index: SliderThumbIndex,
  count: 1 | 2,
  labels: Pick<SliderLabels, 'minimum' | 'maximum'>,
): { readonly 'aria-label': string | undefined; readonly 'aria-labelledby': string | undefined } {
  const own: SliderThumbAuthor | undefined = state.thumbs?.[index];
  const ownLabelledBy = nonEmpty(own?.ariaLabelledBy);
  const fallbackLabel = count === 2 ? (index === 0 ? labels.minimum : labels.maximum) : nonEmpty(state.ariaLabel);
  const fallbackLabelledBy = count === 2 ? undefined : nonEmpty(state.ariaLabelledBy);
  return {
    'aria-label': nonEmpty(own?.ariaLabel) ?? (ownLabelledBy === undefined ? fallbackLabel : undefined),
    'aria-labelledby': ownLabelledBy ?? fallbackLabelledBy,
  };
}

/**
 * The handlers of one input. A handled key has its default prevented, so no browser steps differently and a
 * read-only Slider never moves; a handler that was already prevented is respected.
 *
 * @param index - The thumb.
 * @param send - Receives the events.
 * @returns `onKeyDown`, `onInput` and `onChange`.
 */
export function getSliderInputHandlers(
  index: SliderThumbIndex,
  send: (event: SliderEvent) => void,
): Pick<SliderInputProps, 'onKeyDown' | 'onInput' | 'onChange'> {
  return {
    onKeyDown: (event: KeyboardEvent): void => {
      if (event.defaultPrevented || getSliderKeyBinding(event) === undefined) return;
      event.preventDefault();
      send({ type: 'THUMB.KEY_DOWN', thumb: index, key: event.key, shiftKey: event.shiftKey, event });
    },
    onInput: (event: Event): void => {
      send({ type: 'INPUT.INPUT', thumb: index, value: Number((event.target as HTMLInputElement).value), event });
    },
    onChange: (event: Event): void => {
      send({ type: 'INPUT.CHANGE', thumb: index, event });
    },
  };
}

/**
 * The data attributes of the root: the orientation, the drag and the form facts.
 *
 * @param root - The root props of the form-field control.
 * @param state - The author's props.
 * @returns The data attributes of the root.
 */
export function getSliderRootFacts(
  root: FormFieldControlRootProps,
  state: SliderProps,
): Omit<SliderRootProps, 'class' | 'hidden' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'> {
  return {
    'data-orientation': state.orientation ?? 'horizontal',
    'data-dragging': dataAttr(state.gesture?.kind === 'pointer'),
    'data-disabled': root['data-disabled'],
    'data-readonly': root['data-readonly'],
    'data-required': root['data-required'],
    'data-invalid': root['data-invalid'],
    'data-pending': root['data-pending'],
    'data-touched': root['data-touched'],
    'data-dirty': root['data-dirty'],
    'data-submitted': root['data-submitted'],
    'data-focused': root['data-focused'],
  };
}

/**
 * The error of thumbs that do not fit the value: a pair needs two, a number one.
 *
 * @param state - The author's props.
 * @param resolved - The resolved value.
 * @returns The error, or nothing when the thumbs fit or were not counted.
 */
export function getSliderThumbIssues(state: SliderProps, resolved: ResolvedSlider): readonly SliderIssue[] {
  if (state.thumbCount === undefined || state.thumbCount === resolved.count) return [];
  const mode = resolved.count === 1 ? 'a number, which takes one thumb' : 'a pair, which takes two thumbs';
  return [
    {
      level: 'error',
      message: `CocoKits: the Slider value is ${mode}, but ${String(state.thumbCount)} thumb(s) were written. Write ${String(resolved.count)} thumb(s) or change the value.`,
    },
  ];
}
