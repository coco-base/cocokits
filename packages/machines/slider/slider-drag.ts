import { getSliderKeyBinding, getSliderKeyTarget } from './slider-keys';
import type { ResolvedSlider } from './slider-state';
import { getSliderLimits, isSameSliderValue, setSliderThumb, toSliderValue } from './slider-value';
import type {
  SliderEvent,
  SliderGesture,
  SliderOrientation,
  SliderProps,
  SliderThumbIndex,
  SliderTrackBox,
  SliderTransition,
} from './slider.types';

type Event_<T extends SliderEvent['type']> = Extract<SliderEvent, { type: T }>;

/**
 * Turns a pointer event and the measured track into what the pointer events carry: the coordinate along the
 * axis and the track box. The adapter reads the layout; this stays pure.
 *
 * @param orientation - The orientation of the Slider.
 * @param point - `clientX` and `clientY` of the pointer event.
 * @param rect - `left`, `top`, `width` and `height` of the track.
 * @returns The `pointer` and `track` of the `TRACK.POINTER_*` events.
 */
export function getSliderPointer(
  orientation: SliderOrientation,
  point: { readonly clientX: number; readonly clientY: number },
  rect: { readonly left: number; readonly top: number; readonly width: number; readonly height: number },
): { readonly pointer: number; readonly track: SliderTrackBox } {
  return orientation === 'vertical'
    ? { pointer: point.clientY, track: { start: rect.top, size: rect.height } }
    : { pointer: point.clientX, track: { start: rect.left, size: rect.width } };
}

/**
 * The number under the pointer: the track from `min` to `max`, bottom to top when vertical. A pointer outside
 * the track gives `min` or `max`; a track of no size gives `min`.
 *
 * @param pointer - The pointer coordinate along the axis.
 * @param track - The track box.
 * @param orientation - The orientation of the Slider.
 * @param range - The scale's `min` and `max`.
 * @returns A number between `min` and `max`, not on the grid.
 */
export function getSliderPointerValue(
  pointer: number,
  track: SliderTrackBox,
  orientation: SliderOrientation,
  range: { readonly min: number; readonly max: number },
): number {
  if (!(track.size > 0)) return range.min;
  const along = orientation === 'vertical' ? track.start + track.size - pointer : pointer - track.start;
  const fraction = Math.min(Math.max(along / track.size, 0), 1);
  return range.min + fraction * (range.max - range.min);
}

/**
 * Picks the thumb a press moves: the nearer one; at the same distance the start thumb; when both are at one
 * value, the start thumb for a press before them and the end thumb for a press after them.
 *
 * @param values - The shown values, one or two.
 * @param target - The number under the pointer.
 * @returns The thumb to move.
 */
export function pickSliderThumb(values: readonly number[], target: number): SliderThumbIndex {
  const [start = 0, end] = values;
  if (end === undefined) return 0;
  if (start === end) return target > start ? 1 : 0;
  return Math.abs(target - end) < Math.abs(target - start) ? 1 : 0;
}

const orientationOf = (state: SliderProps): SliderOrientation => state.orientation ?? 'horizontal';

function pointerValue(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'TRACK.POINTER_DOWN' | 'TRACK.POINTER_MOVE'>,
): number {
  return getSliderPointerValue(event.pointer, event.track, orientationOf(state), resolved.scale);
}

/** Moves a thumb; the transition carries `value` only when it differs from the shown value. */
function moveThumb(
  resolved: ResolvedSlider,
  thumb: SliderThumbIndex,
  desired: number,
): Pick<SliderTransition, 'value'> {
  const value = toSliderValue(setSliderThumb(resolved.values, thumb, desired, resolved.scale));
  return isSameSliderValue(value, resolved.shown) ? {} : { value };
}

/** The commit of a gesture: only when it ends on a value different from where it began. */
function endGesture(state: SliderProps, resolved: ResolvedSlider): SliderTransition {
  const start = state.gesture?.startValue;
  const differs = start !== undefined && !isSameSliderValue(start, resolved.shown);
  return differs ? { gesture: null, commit: resolved.shown } : { gesture: null };
}

/** `TRACK.POINTER_DOWN`: the press picks a thumb, moves it and starts the drag; see the pointer table of the spec. */
export function transitionSliderPointerDown(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'TRACK.POINTER_DOWN'>,
): SliderTransition {
  const other = state.gesture?.kind === 'pointer' && state.gesture.pointerId !== event.pointerId;
  if (state.disabled === true || event.button !== 0 || event.targetIsInput === true || other) return {};
  const target = pointerValue(state, resolved, event);
  const thumb = pickSliderThumb(resolved.values, target);
  if (state.readOnly === true) return { focus: thumb };
  return {
    ...moveThumb(resolved, thumb, target),
    focus: thumb,
    capture: true,
    gesture: { kind: 'pointer', thumb, startValue: resolved.shown, pointerId: event.pointerId },
  };
}

/** `TRACK.POINTER_MOVE`: the dragged thumb follows the pointer. */
export function transitionSliderPointerMove(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'TRACK.POINTER_MOVE'>,
): SliderTransition {
  const gesture = state.gesture;
  if (gesture?.kind !== 'pointer' || gesture.pointerId !== event.pointerId) return {};
  if (state.disabled === true || state.readOnly === true) return {};
  return moveThumb(resolved, gesture.thumb, pointerValue(state, resolved, event));
}

/** `TRACK.POINTER_UP`: the drag ends; one commit when the value moved. */
export function transitionSliderPointerUp(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'TRACK.POINTER_UP'>,
): SliderTransition {
  const gesture = state.gesture;
  return gesture?.kind === 'pointer' && gesture.pointerId === event.pointerId ? endGesture(state, resolved) : {};
}

/** `THUMB.KEY_DOWN`: a handled key changes the value and commits it at once. */
export function transitionSliderKey(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'THUMB.KEY_DOWN'>,
): SliderTransition {
  const binding = getSliderKeyBinding(event);
  const current = resolved.values[event.thumb];
  if (state.disabled === true || state.readOnly === true || binding === undefined || current === undefined) return {};
  const limits = getSliderLimits(resolved.values, event.thumb, resolved.scale);
  const { value } = moveThumb(resolved, event.thumb, getSliderKeyTarget(binding, current, limits, resolved.scale));
  return value === undefined ? {} : { value, commit: value };
}

/**
 * `INPUT.INPUT`: the native input moved. The value follows through the same rules; when the input shows another
 * number than the rules allow (read-only, a neighbour's limit, the grid), the adapter writes the shown number back.
 */
export function transitionSliderInput(
  state: SliderProps,
  resolved: ResolvedSlider,
  event: Event_<'INPUT.INPUT'>,
): SliderTransition {
  if (state.disabled === true || event.thumb >= resolved.count) return {};
  if (state.readOnly === true) return { writeBack: event.thumb };
  const { value } = moveThumb(resolved, event.thumb, event.value);
  const allowed = setSliderThumb(resolved.values, event.thumb, event.value, resolved.scale)[event.thumb];
  const writeBack = allowed === event.value ? {} : { writeBack: event.thumb };
  if (value === undefined) return writeBack;
  const gesture: SliderGesture = state.gesture ?? { kind: 'native', thumb: event.thumb, startValue: resolved.shown };
  return { value, gesture, ...writeBack };
}

/** `INPUT.CHANGE`: the native change ends the gesture; one commit when the value moved. */
export function transitionSliderChange(state: SliderProps, resolved: ResolvedSlider): SliderTransition {
  return state.gesture?.kind === 'native' ? endGesture(state, resolved) : {};
}
