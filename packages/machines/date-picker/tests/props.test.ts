import { describe, expect, it } from 'vitest';
import { formFieldIds } from '../../form-field';
import { getFieldSegments, getSegmentProps, getSegmentedFieldFacts, createSegmentedFieldState } from '../../date-field';
import { getPopoverProps } from '../../popover';
import {
  DATE_PICKER_LABELS,
  datePickerAnatomy,
  datePickerMeta,
  getContentProps,
  getDatePickerFacts,
  getFieldContext,
  getFieldProps,
  getRootProps,
  getSeparatorProps,
  getTriggerIconProps,
  getTriggerProps,
  type DatePickerContext,
} from '../index';
import { pickerContext } from './helpers';

const VALUE = new Date(2026, 12 - 1, 5, 14, 35, 20);
const RANGE = { start: new Date(2026, 11, 1), end: new Date(2026, 11, 9) };

function rootOf(context: DatePickerContext) {
  const positions = context.range ? (['start', 'end'] as const) : (['start'] as const);
  const fields = positions.map((position) => {
    const field = getFieldContext(context, position);
    return getSegmentedFieldFacts(createSegmentedFieldState(field), field);
  });
  const facts = getDatePickerFacts(fields, context.range ? { start: null, end: null } : null, context);
  return getRootProps(context, facts);
}

describe('the props per part (criterion 1)', () => {
  it('the root: class, group role, the ten facts and the open state', () => {
    const root = rootOf(pickerContext({ value: VALUE, disabled: true, required: true, touched: true, invalid: true }));
    expect(root).toMatchObject({
      class: 'cck-date-picker',
      role: 'group',
      id: 'p',
      'data-state': 'closed',
      'data-disabled': '',
      'data-required': '',
      'data-invalid': '',
      'data-filled': '',
      'data-touched': '',
      'aria-disabled': 'true',
    });
    expect(rootOf(pickerContext({ open: true }))['data-state']).toBe('open');
    expect(rootOf(pickerContext())['data-filled']).toBeUndefined();
  });

  it('data-invalid waits for touched or submitted, then follows a reason to be invalid', () => {
    const blocked = { value: VALUE, min: '2026-12-10' };
    expect(rootOf(pickerContext(blocked))['data-invalid']).toBeUndefined();
    expect(rootOf(pickerContext({ ...blocked, touched: true }))['data-invalid']).toBe('');
    expect(rootOf(pickerContext({ ...blocked, submitted: true }))['data-invalid']).toBe('');
  });

  it('every data attribute of every part is in the meta', () => {
    const emitted: Record<string, string[]> = {
      root: Object.keys(rootOf(pickerContext())).filter((key) => key.startsWith('data-')),
      field: Object.keys(getFieldProps(pickerContext({ range: true }), 'end')).filter((key) => key.startsWith('data-')),
      trigger: Object.keys(getTriggerProps(pickerContext())).filter((key) => key.startsWith('data-')),
      content: Object.keys(getContentProps(pickerContext())).filter((key) => key.startsWith('data-')),
      separator: Object.keys(getSeparatorProps()).filter((key) => key.startsWith('data-')),
      triggerIcon: Object.keys(getTriggerIconProps()).filter((key) => key.startsWith('data-')),
    };
    for (const [part, keys] of Object.entries(emitted)) {
      const listed = datePickerMeta.dataAttrs[part as keyof typeof datePickerMeta.dataAttrs];
      for (const key of keys) expect(listed, `${part} ${key}`).toContain(key);
    }
    const root = Object.keys(rootOf(pickerContext({ value: VALUE }))).filter((key) => key.startsWith('data-'));
    expect(root.sort()).toEqual([...datePickerMeta.dataAttrs.root].sort());
    for (const key of Object.values(datePickerMeta.dataAttrs).flat()) {
      expect(datePickerMeta.dataAttrDetails?.[key], key).toBeDefined();
    }
  });

  it('the field: a Date picker field is plain, a range field is a named group with its position', () => {
    expect(getFieldProps(pickerContext(), 'start')).toEqual({ class: 'cck-date-picker__field', id: 'p-start' });
    expect(getFieldProps(pickerContext({ range: true }), 'end')).toEqual({
      class: 'cck-date-picker__field',
      id: 'p-end',
      'data-position': 'end',
      role: 'group',
      'aria-label': 'End date',
    });
  });

  it('the separator and the icon are hidden from assistive technology', () => {
    expect(getSeparatorProps()).toEqual({ class: 'cck-date-picker__separator', 'aria-hidden': 'true' });
    expect(getTriggerIconProps()).toEqual({ class: 'cck-date-picker__trigger-icon', 'aria-hidden': 'true' });
  });

  it.each([false, true])('the trigger and the content add to the Popover parts, open %s', (open) => {
    const context = pickerContext({ open });
    const popover = getPopoverProps({ id: 'p', open, modal: true, align: 'start' }, () => undefined);
    const trigger = getTriggerProps(context);
    expect(trigger).toMatchObject({
      class: 'cck-date-picker__trigger',
      type: 'button',
      'aria-label': 'Open calendar',
      'aria-haspopup': popover.trigger['aria-haspopup'],
      'aria-expanded': popover.trigger['aria-expanded'],
      'aria-controls': popover.trigger['aria-controls'],
      'data-state': open ? 'open' : 'closed',
    });
    expect(getContentProps(context)).toMatchObject({
      class: 'cck-date-picker__content',
      id: popover.content.id,
      role: 'dialog',
      tabIndex: -1,
      'aria-modal': 'true',
      'aria-label': 'Calendar',
      'data-state': open ? 'open' : 'closed',
      'data-side': 'bottom',
      'data-align': 'start',
    });
  });

  it('the trigger is disabled while the picker is disabled or read-only, and not otherwise', () => {
    expect(getTriggerProps(pickerContext()).disabled).toBeUndefined();
    expect(getTriggerProps(pickerContext({ disabled: true })).disabled).toBe(true);
    expect(getTriggerProps(pickerContext({ readOnly: true })).disabled).toBe(true);
    expect(getTriggerProps(pickerContext({ field: { state: { disabled: true } } })).disabled).toBe(true);
  });

  it('every class is the anatomy class', () => {
    expect(Object.values(datePickerAnatomy.classes)).toEqual([
      'cck-date-picker',
      'cck-date-picker__field',
      'cck-date-picker__segment',
      'cck-date-picker__separator',
      'cck-date-picker__trigger',
      'cck-date-picker__trigger-icon',
      'cck-date-picker__content',
    ]);
  });

  it('the roles and elements of the meta', () => {
    expect(datePickerMeta.roles).toMatchObject({ root: 'group', segment: 'spinbutton', content: 'dialog' });
    expect(datePickerMeta.defaultElements).toMatchObject({ root: 'div', trigger: 'button' });
    expect(datePickerMeta.apg).toContain('datepicker-dialog');
  });

  it('in a Form field the root takes the control id, the Label names the group and the hint is described', () => {
    const ids = formFieldIds('ff', { hints: [undefined] });
    const context = pickerContext({ field: { ids, hasLabel: true } });
    const root = rootOf(context);
    expect(root).toMatchObject({ id: ids.control, 'aria-labelledby': ids.label });
    expect(root['aria-describedby']).toContain(ids.hints?.[0] ?? 'none');
    const facts = getDatePickerFacts([], null, context);
    expect(facts.control).toMatchObject({ group: true, id: ids.control });
  });

  it('a segment reads the picker anatomy and has a unique id per field', () => {
    const range = pickerContext({ range: true, value: RANGE });
    const ids = (['start', 'end'] as const).flatMap((position) => {
      const field = getFieldContext(range, position);
      const state = createSegmentedFieldState(field);
      return getFieldSegments(state, field).map((segment) => getSegmentProps(segment, state, field).id);
    });
    expect(new Set(ids).size).toBe(ids.length);
    const field = getFieldContext(pickerContext({ value: VALUE }), 'start');
    const state = createSegmentedFieldState(field);
    const day = getFieldSegments(state, field).find((segment) => segment.type === 'day');
    expect(day && getSegmentProps(day, state, field)).toMatchObject({
      class: 'cck-date-picker__segment',
      role: 'spinbutton',
      'data-type': 'day',
    });
    expect(field.anatomy.classes.root).toBe('cck-date-picker__field');
  });
});

describe('the hidden input records (criterion 6)', () => {
  it('a Date picker has one record: YYYY-MM-DD or empty, the name only when given', () => {
    expect(getDatePickerFacts([], null, pickerContext({ value: VALUE, name: 'day' })).formInputs).toEqual([
      { name: 'day', disabled: undefined, required: undefined, values: ['2026-12-05'] },
    ]);
    expect(getDatePickerFacts([], null, pickerContext()).formInputs).toEqual([
      { name: undefined, disabled: undefined, required: undefined, values: [''] },
    ]);
  });

  it('a range picker has two records, each with its own name', () => {
    const facts = getDatePickerFacts(
      [],
      { start: null, end: null },
      pickerContext({ range: true, value: RANGE, startName: 'from', endName: 'to' }),
    );
    expect(facts.formInputs.map((input) => [input.name, input.values[0]])).toEqual([
      ['from', '2026-12-01'],
      ['to', '2026-12-09'],
    ]);
    const none = getDatePickerFacts([], { start: null, end: null }, pickerContext({ range: true }));
    expect(none.formInputs.map((input) => [input.name, input.values[0]])).toEqual([
      [undefined, ''],
      [undefined, ''],
    ]);
  });

  it('required and disabled reach every record', () => {
    const facts = getDatePickerFacts(
      [],
      { start: null, end: null },
      pickerContext({ range: true, required: true, disabled: true, startName: 'a', endName: 'b' }),
    );
    for (const input of facts.formInputs) expect(input).toMatchObject({ required: true, disabled: true });
  });
});

describe('the labels (criterion 7)', () => {
  const german = { openCalendar: 'Kalender öffnen', calendar: 'Kalender', startDate: 'Von', endDate: 'Bis' };

  it('has the English default of each key', () => {
    expect(DATE_PICKER_LABELS).toEqual({
      openCalendar: 'Open calendar',
      calendar: 'Calendar',
      startDate: 'Start date',
      endDate: 'End date',
    });
  });

  it('each key reaches its part', () => {
    const context = pickerContext({ range: true, labels: german });
    expect(getTriggerProps(context)['aria-label']).toBe('Kalender öffnen');
    expect(getContentProps(context)['aria-label']).toBe('Kalender');
    expect(getFieldProps(context, 'start')['aria-label']).toBe('Von');
    expect(getFieldProps(context, 'end')['aria-label']).toBe('Bis');
  });

  it('a given label replaces one key; an undefined one is ignored', () => {
    const context = pickerContext({ labels: { calendar: 'Pick', openCalendar: undefined } });
    expect(getContentProps(context)['aria-label']).toBe('Pick');
    expect(getTriggerProps(context)['aria-label']).toBe('Open calendar');
  });

  function nameOf(context: DatePickerContext, position: 'start' | 'end') {
    const field = getFieldContext(context, position);
    const state = createSegmentedFieldState(field);
    const month = getFieldSegments(state, field).find((segment) => segment.type === 'month');
    if (!month) throw new Error('no month');
    return getSegmentProps(month, state, field);
  }

  it('a range segment name holds the unit, the side and the field name', () => {
    expect(nameOf(pickerContext({ range: true, ariaLabel: 'Trip dates' }), 'start')['aria-label']).toBe(
      'month, Start date, Trip dates',
    );
    expect(nameOf(pickerContext({ range: true }), 'end')['aria-label']).toBe('month, End date');
  });

  it('a range segment named by the Label points at itself, its field and the Label', () => {
    const ids = formFieldIds('ff', {});
    const segment = nameOf(pickerContext({ range: true, field: { ids, hasLabel: true } }), 'end');
    expect(segment['aria-labelledby']).toBe(`${ids.control}-end-month ${ids.control}-end ${ids.label}`);
  });

  it('a Date picker segment keeps the 077 name', () => {
    expect(nameOf(pickerContext({ ariaLabel: 'Birthday' }), 'start')['aria-label']).toBe('month, Birthday');
  });
});
