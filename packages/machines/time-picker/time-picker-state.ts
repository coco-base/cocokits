import { toTime, type Time } from '@cocokits/cdk/date';
import { createSegmentedFieldState, type SegmentedFieldContext } from '../date-field';
import { resolveFormFieldState } from '../form-field';
import { resolveSelectHighlight, type SelectItem, type SelectListState } from '../select';
import { getTimeFieldContext, type TimeFieldProps } from '../time-field';
import {
  TIME_PICKER_MAX_GENERATED,
  applyOptionConfig,
  countGeneratedOptions,
  createOptionLabel,
  generateTimeOptions,
  listBounds,
  resolveIntervalSeconds,
  sameTimeAt,
  toOptionItems,
} from './time-picker-options';
import { timePickerAnatomy } from './time-picker.anatomy';
import type {
  TimePickerDiagnostic,
  TimePickerInitialHighlight,
  TimePickerLabels,
  TimePickerProps,
  TimePickerState,
  TimePickerTracked,
} from './time-picker.types';

/** The built-in texts of the Time picker. */
export const DEFAULT_TIME_PICKER_LABELS: TimePickerLabels = { trigger: 'Choose time' };

const nonEmpty = (text: string | undefined): string | undefined => (text === '' ? undefined : text);

function diagnose(props: TimePickerProps, generated: number): readonly TimePickerDiagnostic[] {
  const { options } = props;
  const found: TimePickerDiagnostic[] = [];
  if (options !== undefined && props.interval !== undefined) {
    found.push({
      level: 'error',
      message: 'CocoKits: a Time picker has both `options` and `interval`. With `options` the interval is ignored.',
    });
  }
  if (options?.length === 0) {
    found.push({ level: 'error', message: 'CocoKits: a Time picker has an empty `options` list, so it never opens.' });
  }
  if (options === undefined && generated > TIME_PICKER_MAX_GENERATED) {
    found.push({
      level: 'warning',
      message: `CocoKits: a Time picker generates ${String(generated)} options; set a larger \`interval\` or give \`options\`.`,
    });
  }
  return found;
}

/** The props that belong to the picker, not to the segments of a Time field. */
const PICKER_PROPS: ReadonlySet<string> = new Set<keyof TimePickerProps>([
  'segmentLabels',
  'labels',
  'interval',
  'fallbackInterval',
  'options',
  'optionConfig',
  'today',
  'side',
  'align',
]);

/** The engine context with the anatomy of this block, from the props of the field. */
function createContext(props: TimePickerProps): SegmentedFieldContext {
  const field = Object.fromEntries(Object.entries(props).filter(([name]) => !PICKER_PROPS.has(name)));
  return {
    ...getTimeFieldContext({ ...(field as TimeFieldProps), labels: props.segmentLabels }),
    anatomy: timePickerAnatomy,
  };
}

/** How many options a generated list of these props holds, without building it; 0 with `options`. */
function countItems(props: TimePickerProps, context: SegmentedFieldContext): number {
  if (props.options !== undefined) return 0;
  const { min, max } = listBounds(context);
  return countGeneratedOptions(min, max, resolveIntervalSeconds(props.interval, props.fallbackInterval));
}

/** The options of the list: the given ones, else a generated list, with `optionConfig` applied. */
function createItems(props: TimePickerProps, context: SegmentedFieldContext, day: Date): readonly SelectItem<Time>[] {
  const granularity = props.granularity ?? 'minute';
  const { min, max } = listBounds(context);
  const listed =
    props.options === undefined
      ? generateTimeOptions(
          min,
          max,
          resolveIntervalSeconds(props.interval, props.fallbackInterval),
          createOptionLabel(context, granularity),
        )
      : toOptionItems(props.options);
  return applyOptionConfig(listed, props.optionConfig, day, granularity);
}

/** Runs `build` on the first call and keeps the result. */
function once<T>(build: () => T): () => T {
  let built: { readonly value: T } | undefined;
  return () => (built ??= { value: build() }).value;
}

/**
 * Builds the state of a Time picker from the author's props and what the adapter tracks. The list is built only for
 * an open picker, one whose list is still in the document, and on the first `listItems()` call of a closed one (the
 * events that open it ask); an adapter keeps the result until a prop or the value changes.
 *
 * @param props - The author's props and the facts of the control.
 * @param tracked - The segment state, the open model and the highlight.
 * @returns The state.
 */
export function createTimePickerState(props: TimePickerProps, tracked: TimePickerTracked = {}): TimePickerState {
  const context = createContext(props);
  const granularity = props.granularity ?? 'minute';
  const segments = tracked.segments ?? createSegmentedFieldState(context);
  const listItems = once(() => createItems(props, context, segments.value ?? props.today));
  const open = tracked.open ?? false;
  const mounted = tracked.mounted ?? open;
  return {
    id: nonEmpty(context.id) ?? context.field?.ids?.control ?? context.generatedId,
    context,
    segments,
    open,
    mounted,
    highlighted: tracked.highlighted,
    items: open || mounted ? listItems() : [],
    listItems,
    value: segments.value === null ? null : toTime(segments.value),
    isItemEqual: sameTimeAt(granularity),
    granularity,
    labels: { trigger: props.labels?.trigger ?? DEFAULT_TIME_PICKER_LABELS.trigger },
    today: props.today,
    side: props.side,
    align: props.align,
    diagnostics: diagnose(props, countItems(props, context)),
  };
}

/** Whether the picker acts: neither it nor its Form field is disabled or read only. */
export function isInteractive(state: TimePickerState): boolean {
  const { disabled, readOnly } = resolveFormFieldState(state.context.field?.state, state.context);
  return !disabled && !readOnly;
}

/**
 * The first option equal to the value in the units the granularity shows: the one selected option, so the list and
 * the segments agree. None for a `null` value or a value between options.
 */
export function findSelectedItem(state: TimePickerState): TimePickerState['items'][number] | undefined {
  const { value } = state;
  return value === null ? undefined : state.items.find((item) => state.isItemEqual(item.value, value));
}

/**
 * The state the list slice of the Select reads: the whole list, and as its value the one selected option (compared by
 * identity).
 */
export function getListState(state: TimePickerState): SelectListState<Time> {
  const items = state.listItems();
  return { ...state, items, value: findSelectedItem({ ...state, items })?.value ?? null, isItemEqual: Object.is };
}

/** The key the highlight starts on: the selected option (else the first enabled), the first or the last enabled one. */
export function startHighlight(state: TimePickerState, initial: TimePickerInitialHighlight): string | null {
  return resolveSelectHighlight(getListState(state), initial);
}
