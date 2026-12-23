import { getFieldSegments, getSegmentProps, getSegmentedFieldProps } from '../date-field';
import { groupLabelledBy } from '../form-field';
import { getSelectOptionProps, selectItemId, type SelectListClasses } from '../select';
import { createTimePickerKeyDown, createTimePickerSegmentKeyDown } from './time-picker-keyboard';
import { getListState } from './time-picker-state';
import { timePickerAnatomy } from './time-picker.anatomy';
import type { TimePickerEvent, TimePickerParts, TimePickerState, TimePickerTriggerProps } from './time-picker.types';

const { classes } = timePickerAnatomy;

/** The list has no option groups; the class of a group is never used. */
const LIST_CLASSES: SelectListClasses = { option: classes.option, optionGroup: classes.option };

const nonEmpty = (text: string | undefined): string | undefined => (text === '' ? undefined : text);

/**
 * The name of the trigger: the text of its label, then the name of the picker. With label ids on the root the
 * trigger is named by itself and those ids; with only an `aria-label` it is "`<trigger text>, <aria-label>`".
 */
function triggerNaming(
  state: TimePickerState,
  id: string,
  labelledBy: string | undefined,
): Pick<TimePickerTriggerProps, 'aria-label' | 'aria-labelledby'> {
  const text = state.labels.trigger;
  const ariaLabel = nonEmpty(state.context.ariaLabel);
  return {
    'aria-label': labelledBy === undefined && ariaLabel !== undefined ? `${text}, ${ariaLabel}` : text,
    'aria-labelledby': labelledBy === undefined ? undefined : `${id} ${labelledBy}`,
  };
}

/**
 * Computes the props of every Time picker part and the state it reports to its field. Pure: no DOM, same result on
 * the server and the client. The handlers send events; they compute nothing while the props are computed. The
 * picker is a group control of its Form field: the root takes the control id and the hint and error ids, the Label
 * names the group, and the trigger and the list take their names from the same source. The segments are the segment
 * engine's, called with the anatomy of this block.
 *
 * @param state - The state, from `createTimePickerState`.
 * @param send - Receives the events of the handlers; pass them to `transitionTimePicker`.
 * @returns The props of each part (a function for each segment and option), the key hook of the segments and the
 * control state.
 */
export function getTimePickerProps(state: TimePickerState, send: (event: TimePickerEvent) => void): TimePickerParts {
  const { context } = state;
  const base = getSegmentedFieldProps(state.segments, context);
  const id = base.root.id;
  const contentId = `${id}-content`;
  const dataState = state.open ? 'open' : 'closed';
  const interactive = base.root['data-disabled'] === undefined && base.root['data-readonly'] === undefined;
  const labelledBy = groupLabelledBy(context, context.field);
  const triggerId = `${id}-trigger`;
  const active = state.open ? state.items.find((item) => item.key === state.highlighted) : undefined;
  return {
    root: { ...base.root, 'data-state': dataState },
    field: { class: classes.field },
    segments: getFieldSegments(state.segments, context),
    segment: (segment) => getSegmentProps(segment, state.segments, context),
    segmentKeyDown: createTimePickerSegmentKeyDown(state, send),
    trigger: {
      class: classes.trigger,
      id: triggerId,
      type: 'button',
      role: 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': state.open ? 'true' : 'false',
      'aria-controls': state.mounted ? contentId : undefined,
      'aria-activedescendant': active === undefined ? undefined : selectItemId(id, active),
      ...triggerNaming(state, triggerId, labelledBy),
      disabled: interactive ? undefined : true,
      'data-state': dataState,
      onClick: (event) => {
        if (interactive && !event.defaultPrevented) send({ type: 'TRIGGER.CLICK', event });
      },
      onKeyDown: createTimePickerKeyDown(state, send),
      onKeyUp: (event) => {
        if (event.key === ' ') event.preventDefault();
      },
    },
    triggerIcon: { class: classes.triggerIcon, 'aria-hidden': 'true' },
    content: {
      class: classes.content,
      id: contentId,
      tabindex: -1,
      role: 'listbox',
      'aria-labelledby': labelledBy,
      'aria-label': labelledBy === undefined ? nonEmpty(context.ariaLabel) : undefined,
      'data-state': dataState,
      'data-side': state.side ?? 'bottom',
      'data-align': state.align ?? 'start',
      onMouseDown: (event) => {
        event.preventDefault();
      },
    },
    option: (item) => getSelectOptionProps({ ...getListState(state), id }, item, send, LIST_CLASSES),
    optionContent: { class: classes.optionContent },
    optionIndicator: { class: classes.optionIndicator, 'aria-hidden': 'true' },
    formInput: base.formInput,
    facts: base.facts,
    named: base.named,
    control: base.control,
  };
}
