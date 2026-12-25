import { dataAttr } from '@cocokits/utils';
import {
  getFormFieldControlProps,
  groupLabelledBy,
  resolveFormFieldState,
  type FormFieldRootProps,
  type FormFieldState,
} from '../form-field';
import {
  formatDigits,
  getDayPeriodTexts,
  getHiddenInputText,
  getLayout,
  getLimits,
  getMonthName,
  isOutOfRange,
  usesDayPeriod,
} from './segmented-field-values';
import { getUnitName } from './unit-names';
import type {
  EditableUnit,
  FieldSegment,
  SegmentedFieldContext,
  SegmentedFieldFacts,
  SegmentedFieldParts,
  SegmentedFieldState,
  SegmentProps,
} from './segmented-field.types';

const DEFAULT_PLACEHOLDERS: Readonly<Record<EditableUnit, string>> = {
  year: 'yyyy',
  month: 'mm',
  day: 'dd',
  hour: '––',
  minute: '––',
  second: '––',
  dayPeriod: '',
};

const nonEmpty = (text: string | undefined): string | undefined => (text === '' ? undefined : text);

/** The text of an empty unit: the label of the field, else the default of the unit. */
function placeholderOf(unit: EditableUnit, context: SegmentedFieldContext): string {
  const own = context.labels?.[`${unit}Placeholder`];
  if (own !== undefined) return own;
  return unit === 'dayPeriod' ? getDayPeriodTexts(context.locale)[0] : DEFAULT_PLACEHOLDERS[unit];
}

function unitText(unit: EditableUnit, state: SegmentedFieldState, context: SegmentedFieldContext, pad: number): string {
  const number = state.numbers[unit];
  const typed = state.typed[unit];
  if (unit === 'dayPeriod')
    return number === undefined ? placeholderOf(unit, context) : (getDayPeriodTexts(context.locale)[number] ?? '');
  if (typed !== undefined) return formatDigits(typed, context.locale);
  return number === undefined ? placeholderOf(unit, context) : formatDigits(number, context.locale, pad);
}

/**
 * The id of the root: the author's, else the control id of the FormField, else the one the adapter generated.
 *
 * @param context - The field.
 * @returns The id.
 */
function rootId(context: SegmentedFieldContext): string {
  return nonEmpty(context.id) ?? context.field?.ids?.control ?? context.generatedId;
}

/**
 * Whether the field is disabled or read only, by its own props OR by its Form field.
 *
 * @param context - The field.
 * @returns The resolved facts.
 */
export function getFieldAccess(context: SegmentedFieldContext): Pick<FormFieldState, 'disabled' | 'readOnly'> {
  return resolveFormFieldState(context.field?.state, context);
}

/**
 * The segments of the field in reading order: the editable units and the fixed text between them, with the
 * numbers or the placeholders to show.
 *
 * @param state - The state of the field.
 * @param context - The field.
 * @returns One entry per segment, each with a unique `id`.
 */
export function getFieldSegments(state: SegmentedFieldState, context: SegmentedFieldContext): readonly FieldSegment[] {
  const id = rootId(context);
  let literals = 0;
  return getLayout(context).parts.map((part): FieldSegment => {
    const { unit } = part;
    if (unit === undefined) {
      literals += 1;
      return {
        id: `${id}-literal-${String(literals)}`,
        type: 'literal',
        text: part.text,
        isPlaceholder: false,
        isEditable: false,
      };
    }
    return {
      id: `${id}-${unit}`,
      type: unit,
      text: unitText(unit, state, context, part.pad),
      isPlaceholder: state.numbers[unit] === undefined && state.typed[unit] === undefined,
      isEditable: true,
    };
  });
}

/**
 * The facts a root needs.
 *
 * @param state - The state of the field.
 * @param context - The field.
 * @returns Whether it is incomplete, filled, out of range, and the text of the hidden input.
 */
export function getSegmentedFieldFacts(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
): SegmentedFieldFacts {
  return {
    incomplete: state.incomplete,
    filled: state.value !== null,
    outOfRange: isOutOfRange(state.value, context),
    hiddenInputText: getHiddenInputText(state.value, context),
  };
}

function controlOf(state: SegmentedFieldState, context: SegmentedFieldContext) {
  const facts = getSegmentedFieldFacts(state, context);
  return getFormFieldControlProps(
    {
      ...context,
      filled: facts.filled,
      invalid: context.invalid === true || facts.outOfRange,
      focused: context.focused === true || state.focused !== null,
    },
    context.field,
  );
}

function valueText(
  segment: FieldSegment,
  unit: EditableUnit,
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
): string {
  const number = state.numbers[unit];
  if (number === undefined && state.typed[unit] === undefined) return context.labels?.empty ?? 'Empty';
  if (number === undefined) return segment.text;
  if (unit === 'month') return `${segment.text}, ${getMonthName(number, state.numbers, context)}`;
  const period = state.numbers.dayPeriod;
  if (unit === 'hour' && usesDayPeriod(context) && period !== undefined) {
    return `${segment.text} ${getDayPeriodTexts(context.locale)[period] ?? ''}`;
  }
  return segment.text;
}

/** The name of a segment: the unit, then the field. */
function nameAttrs(
  segment: FieldSegment,
  unit: EditableUnit,
  context: SegmentedFieldContext,
): Pick<SegmentProps, 'aria-label' | 'aria-labelledby'> {
  const labelledBy = groupLabelledBy(context, context.field);
  const unitName = context.labels?.[unit] ?? getUnitName(unit, context.locale);
  const fieldLabel = nonEmpty(context.ariaLabel);
  return {
    'aria-label': labelledBy === undefined && fieldLabel !== undefined ? `${unitName}, ${fieldLabel}` : unitName,
    'aria-labelledby': labelledBy === undefined ? undefined : `${segment.id} ${labelledBy}`,
  };
}

/**
 * The attributes of one segment: class, role, name, value, state and `data-*`.
 *
 * @param segment - One entry of {@link getFieldSegments}.
 * @param state - The state of the field.
 * @param context - The field.
 * @returns The props; a literal gets only its class, `data-type` and `aria-hidden`.
 */
export function getSegmentProps(
  segment: FieldSegment,
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
): SegmentProps {
  const base = { id: segment.id, class: context.anatomy.classes.segment, 'data-type': segment.type };
  if (!segment.isEditable) return { ...base, 'aria-hidden': 'true' };
  const unit = segment.type as EditableUnit;
  const { root } = controlOf(state, context);
  const disabled = root.disabled === true;
  const readOnly = root.readonly === true;
  const editable = !disabled && !readOnly;
  const shownInvalid = root['aria-invalid'] === 'true';
  const { min, max } = getLimits(unit, state.numbers, context);
  const first = getLayout(context).order[0] === unit;
  return {
    ...base,
    ...nameAttrs(segment, unit, context),
    'data-placeholder': dataAttr(segment.isPlaceholder),
    role: 'spinbutton',
    tabindex: disabled ? undefined : 0,
    contenteditable: editable ? 'true' : undefined,
    inputmode: editable && unit !== 'dayPeriod' ? 'numeric' : undefined,
    spellcheck: editable ? 'false' : undefined,
    autocorrect: editable ? 'off' : undefined,
    'aria-valuenow': state.numbers[unit],
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuetext': valueText(segment, unit, state, context),
    'aria-invalid': shownInvalid ? 'true' : undefined,
    'aria-required': root.required === true ? 'true' : undefined,
    'aria-readonly': readOnly ? 'true' : undefined,
    'aria-disabled': disabled ? 'true' : undefined,
    'aria-describedby': first || shownInvalid ? root['aria-describedby'] : undefined,
  };
}

/**
 * The props of the root and of the hidden input, and the state the field reports to its FormField. The field is a
 * group: its Label names it. `data-invalid` follows the shown invalid state (`invalid` or out of range, after the
 * user touched the field or tried to submit).
 *
 * @param state - The state of the field.
 * @param context - The field.
 * @returns The root props, the hidden input props, whether the field is named, the control state and the facts.
 */
export function getSegmentedFieldProps(
  state: SegmentedFieldState,
  context: SegmentedFieldContext,
): SegmentedFieldParts {
  const own = getSegmentedFieldFacts(state, context);
  const { root: control, control: reported } = controlOf(state, context);
  const { id, name, disabled, required, 'aria-describedby': described } = control;
  const facts = Object.fromEntries(
    Object.entries(control).filter(([key]) => key === 'hidden' || key.startsWith('data-')),
  ) as Omit<FormFieldRootProps, 'class'>;
  const labelledBy = groupLabelledBy(context, context.field);
  const ariaLabel = nonEmpty(context.ariaLabel);
  return {
    root: {
      class: context.anatomy.classes.root,
      role: 'group',
      ...facts,
      id: id ?? context.generatedId,
      'data-invalid': dataAttr(control['aria-invalid'] === 'true'),
      'aria-label': ariaLabel,
      'aria-labelledby': labelledBy,
      'aria-describedby': described,
      'aria-disabled': disabled === true ? 'true' : undefined,
    },
    formInput: { name, disabled, required, values: [own.hiddenInputText] },
    named: ariaLabel !== undefined || labelledBy !== undefined,
    control: { ...reported, group: true },
    facts: own,
  };
}
