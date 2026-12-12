import { formatNumber } from '@cocokits/cdk/i18n';
import { dataAttr } from '@cocokits/utils';
import { getFormFieldControlProps, groupLabelledBy, type FormFieldControlContext } from '../form-field';
import {
  transitionSliderChange,
  transitionSliderInput,
  transitionSliderKey,
  transitionSliderPointerDown,
  transitionSliderPointerMove,
  transitionSliderPointerUp,
} from './slider-drag';
import {
  getSliderInputHandlers,
  getSliderInputIds,
  getSliderInputNaming,
  getSliderRootFacts,
  getSliderThumbIssues,
  nonEmpty,
} from './slider-parts';
import { getSliderMarkProps, sliderPercent } from './slider-marks';
import { resolveSlider } from './slider-state';
import { getSliderLimits, isSameSliderValue, normalizeSliderValue } from './slider-value';
import { sliderAnatomy } from './slider.anatomy';
import type {
  SliderEvent,
  SliderInputProps,
  SliderLabels,
  SliderParts,
  SliderProps,
  SliderThumbIndex,
  SliderTransition,
} from './slider.types';

/** The built-in texts. The adapter merges its config levels over them; the three frameworks share these. */
export const DEFAULT_SLIDER_LABELS: SliderLabels = {
  minimum: 'Minimum',
  maximum: 'Maximum',
  range: (start, end) => `${start} – ${end}`,
};

const DEFAULT_LOCALE = 'en-US';

/**
 * Computes what the adapter does after an event. Pure: the state is the props with the gesture of the last
 * transition, and nothing is changed.
 *
 * - A press on the track picks the nearer thumb, moves it, focuses it and starts a drag; a move follows the
 *   pointer; the release ends the drag with one commit when the value moved.
 * - A handled key moves one thumb and commits at once.
 * - A native `input` event moves the thumb by the same rules; a number the rules refuse is written back; the
 *   native `change` event commits once.
 * - A disabled Slider does nothing; a read-only one only focuses on a press and writes the native value back.
 *
 * @param state - The props, with the `gesture` of the last transition.
 * @param event - The event a handler or the adapter sent.
 * @returns The value to emit, the commit, the focus request, the next gesture and the write-back; empty when
 * nothing changes.
 */
export function transitionSlider(state: SliderProps, event: SliderEvent): SliderTransition {
  const resolved = resolveSlider(state);
  switch (event.type) {
    case 'TRACK.POINTER_DOWN':
      return transitionSliderPointerDown(state, resolved, event);
    case 'TRACK.POINTER_MOVE':
      return transitionSliderPointerMove(state, resolved, event);
    case 'TRACK.POINTER_UP':
      return transitionSliderPointerUp(state, resolved, event);
    case 'THUMB.KEY_DOWN':
      return transitionSliderKey(state, resolved, event);
    case 'INPUT.INPUT':
      return transitionSliderInput(state, resolved, event);
    case 'INPUT.CHANGE':
      return transitionSliderChange(state, resolved);
    case 'VALUE.SET': {
      const { value } = normalizeSliderValue(event.value, resolved.scale);
      return isSameSliderValue(value, resolved.shown) ? {} : { value };
    }
  }
}

/**
 * Computes the props of every Slider part and the state it reports to its field. Pure: no DOM, same result on the
 * server and the client; the three geometry variables are functions of the value, `min` and `max`. The handlers
 * send events; they compute nothing while the props are computed. The pointer events come from the adapter, which
 * measures the track (see `getSliderPointer`).
 *
 * @param state - The author's props and the tracked facts.
 * @param send - Receives the events of the input handlers; pass them to {@link transitionSlider}.
 * @param field - What the enclosing FormField gives the Slider; leave it out outside a field.
 * @returns The props of each part, the shown value, the text of the value part, the issues and the control state.
 */
export function getSliderProps(
  state: SliderProps,
  send: (event: SliderEvent) => void,
  field?: FormFieldControlContext,
): SliderParts {
  const { classes } = sliderAnatomy;
  const resolved = resolveSlider(state);
  const { scale, values, count } = resolved;
  const range = count === 2;
  const labels = { ...DEFAULT_SLIDER_LABELS, ...state.labels };
  const { root, control } = getFormFieldControlProps({ ...state, filled: true }, field);
  const texts = values.map((value) => formatNumber(value, state.locale ?? DEFAULT_LOCALE, state.format));
  const [startText = '', endText = ''] = texts;
  const inputIds = getSliderInputIds(state, count, field);
  const facts = {
    'data-orientation': state.orientation ?? 'horizontal',
    'data-disabled': root['data-disabled'],
  } as const;
  const at = (index: SliderThumbIndex): string => sliderPercent(values[index] ?? scale.min, scale.min, scale.max);
  const labelledBy = groupLabelledBy(state, field);
  const ariaLabel = nonEmpty(state.ariaLabel);

  function input(index: SliderThumbIndex): SliderInputProps {
    const own = state.thumbs?.[index];
    const limits = getSliderLimits(values, index, scale);
    return {
      class: classes.input,
      id: inputIds[index] ?? `${state.baseId}-input-${String(index)}`,
      type: 'range',
      name: nonEmpty(own?.name) ?? root.name,
      form: nonEmpty(state.form),
      min: limits.min,
      max: limits.max,
      step: scale.step,
      value: values[index] ?? scale.min,
      disabled: root.disabled,
      'aria-orientation': state.orientation === 'vertical' ? 'vertical' : undefined,
      'aria-readonly': root.readonly ? 'true' : undefined,
      'aria-valuetext': nonEmpty(own?.ariaValueText) ?? (state.format === undefined ? undefined : texts[index]),
      ...getSliderInputNaming(state, index, count, labels),
      'aria-invalid': root['aria-invalid'],
      'aria-describedby': range ? undefined : root['aria-describedby'],
      ...getSliderInputHandlers(index, send),
    };
  }

  return {
    root: {
      class: classes.root,
      hidden: root.hidden,
      role: range ? 'group' : undefined,
      'aria-label': range ? ariaLabel : undefined,
      'aria-labelledby': range ? labelledBy : undefined,
      'aria-describedby': range ? root['aria-describedby'] : undefined,
      ...getSliderRootFacts(root, state),
    },
    track: { class: classes.track, ...facts },
    range: {
      class: classes.range,
      ...facts,
      style: { '--slider-range-start': range ? at(0) : '0%', '--slider-range-end': at(range ? 1 : 0) },
    },
    thumb: (index) => ({
      class: classes.thumb,
      ...facts,
      'data-dragging': dataAttr(state.gesture?.kind === 'pointer' && state.gesture.thumb === index),
      'data-thumb': range ? (index === 0 ? 'start' : 'end') : undefined,
      style: { '--slider-thumb-position': at(index) },
    }),
    input,
    marks: { class: classes.marks, ...facts, 'aria-hidden': 'true' },
    mark: (value) => getSliderMarkProps(value, scale, values, { class: classes.mark, ...facts }),
    value: { class: classes.value, ...facts, for: inputIds.join(' '), 'aria-live': 'off' },
    valueText: range ? labels.range(startText, endText) : startText,
    shown: resolved.shown,
    count,
    inputIds,
    issues: [...resolved.issues, ...getSliderThumbIssues(state, resolved)],
    control: { ...control, id: range ? undefined : inputIds[0], ...(range ? { group: true as const } : {}) },
  };
}
