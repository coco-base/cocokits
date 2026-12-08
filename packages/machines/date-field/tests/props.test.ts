import { describe, expect, it } from 'vitest';
import { formFieldIds } from '../../form-field';
import { getFieldSegments, getSegmentProps, getSegmentedFieldProps } from '../segmented-field-view';
import type { SegmentedFieldContext, SegmentProps } from '../segmented-field.types';
import { dateContext, harness, timeContext } from './helpers';

const VALUE = new Date(2026, 11, 5, 14, 35, 20);

function props(context: SegmentedFieldContext, type: string): SegmentProps {
  const h = harness(context);
  const segment = getFieldSegments(h.state, context).find((candidate) => candidate.type === type);
  if (!segment) throw new Error(`no ${type} segment`);
  return getSegmentProps(segment, h.state, context);
}

const ids = formFieldIds('ff', { hints: [undefined] });
const inField = { ids, hasLabel: true };

describe('segment roles and ARIA (criterion 7)', () => {
  it('is a spinbutton with the shown number, its limits and its text', () => {
    expect(props(dateContext({ value: VALUE }), 'day')).toMatchObject({
      role: 'spinbutton',
      class: 'cck-date-field__segment',
      'data-type': 'day',
      tabindex: 0,
      contenteditable: 'true',
      inputmode: 'numeric',
      spellcheck: 'false',
      autocorrect: 'off',
      'aria-valuenow': 5,
      'aria-valuemin': 1,
      'aria-valuemax': 31,
      'aria-valuetext': '5',
    });
  });

  it('reads the month with its long name and limits the day by the month', () => {
    expect(props(dateContext({ value: VALUE }), 'month')['aria-valuetext']).toBe('12, December');
    expect(props(dateContext({ value: new Date(2026, 1, 3) }), 'day')['aria-valuemax']).toBe(28);
  });

  it('reads an empty unit as Empty, with no value and the placeholder attribute', () => {
    const empty = props(dateContext(), 'year');
    expect(empty['aria-valuetext']).toBe('Empty');
    expect(empty['aria-valuenow']).toBeUndefined();
    expect(empty['data-placeholder']).toBe('');
    expect(props(dateContext({ value: VALUE }), 'year')['data-placeholder']).toBeUndefined();
    expect(props(dateContext({ labels: { empty: 'Leer' } }), 'year')['aria-valuetext']).toBe('Leer');
  });

  it('gives the day period 0 / 1 with min 0 and max 1 and its text, and no numeric keyboard', () => {
    const pm = props(timeContext({ value: VALUE }), 'dayPeriod');
    expect(pm).toMatchObject({ 'aria-valuenow': 1, 'aria-valuemin': 0, 'aria-valuemax': 1, 'aria-valuetext': 'PM' });
    expect(pm.inputmode).toBeUndefined();
    expect(props(timeContext({ value: new Date(2026, 0, 1, 3) }), 'dayPeriod')['aria-valuenow']).toBe(0);
  });

  it('reads a 12-hour hour with its day period, and recomputes it when the period changes', () => {
    const h = harness(timeContext({ value: VALUE }));
    const read = () => {
      const hour = getFieldSegments(h.state, h.context)[0];
      return hour ? getSegmentProps(hour, h.state, h.context)['aria-valuetext'] : undefined;
    };
    expect(read()).toBe('2 PM');
    h.key('dayPeriod', 'ArrowUp');
    expect(read()).toBe('2 AM');
    expect(props(timeContext({ value: VALUE }), 'hour')).toMatchObject({ 'aria-valuemin': 1, 'aria-valuemax': 12 });
    expect(props(timeContext({ value: VALUE, hourCycle: 24 }), 'hour')).toMatchObject({
      'aria-valuemin': 0,
      'aria-valuemax': 23,
      'aria-valuetext': '14',
    });
  });

  it('is named by its unit, then by the Label of the field through aria-labelledby', () => {
    const segment = props(dateContext({ field: inField }), 'day');
    expect(segment['aria-label']).toBe('day');
    expect(segment['aria-labelledby']).toBe('ff-control-day ff-label');
  });

  it('is named by the unit and the aria-label of the field when only that exists', () => {
    const segment = props(dateContext({ ariaLabel: 'Birthday' }), 'day');
    expect(segment['aria-label']).toBe('day, Birthday');
    expect(segment['aria-labelledby']).toBeUndefined();
    expect(props(dateContext({ ariaLabelledBy: 'mine' }), 'day')['aria-labelledby']).toBe('f-day mine');
  });

  it('takes the unit name from the locale and from labels', () => {
    expect(props(dateContext({ locale: 'de-DE' }), 'day')['aria-label']).toBe('Tag');
    expect(props(dateContext({ labels: { day: 'Day of month' } }), 'day')['aria-label']).toBe('Day of month');
  });

  it('describes the first editable segment, and every segment while invalid is shown', () => {
    const field = { ...inField };
    const quiet = dateContext({ field });
    expect(props(quiet, 'month')['aria-describedby']).toBe('ff-hint-1');
    expect(props(quiet, 'day')['aria-describedby']).toBeUndefined();
    const shown = dateContext({ field, invalid: true, touched: true });
    expect(props(shown, 'day')['aria-describedby']).toBe('ff-hint-1');
    expect(props(shown, 'day')['aria-invalid']).toBe('true');
    expect(props(dateContext({ field, invalid: true }), 'day')['aria-invalid']).toBeUndefined();
  });

  it('flags an out-of-range value as invalid once touched', () => {
    const context = dateContext({ value: VALUE, max: '2026-01-01', touched: true });
    expect(props(context, 'day')['aria-invalid']).toBe('true');
  });

  it('hides a literal from assistive technology', () => {
    const context = dateContext();
    const h = harness(context);
    const literal = getFieldSegments(h.state, context).find((segment) => segment.type === 'literal');
    expect(literal && getSegmentProps(literal, h.state, context)).toEqual({
      id: 'f-literal-1',
      class: 'cck-date-field__segment',
      'data-type': 'literal',
      'aria-hidden': 'true',
    });
  });

  it('disabled: not focusable, not editable, still announced as disabled', () => {
    const segment = props(dateContext({ value: VALUE, disabled: true }), 'day');
    expect(segment.tabindex).toBeUndefined();
    expect(segment.contenteditable).toBeUndefined();
    expect(segment['aria-disabled']).toBe('true');
  });

  it('read-only: focusable, not editable', () => {
    const segment = props(dateContext({ value: VALUE, readOnly: true }), 'day');
    expect(segment.tabindex).toBe(0);
    expect(segment.contenteditable).toBeUndefined();
    expect(segment['aria-readonly']).toBe('true');
  });

  it('required: aria-required on the segment', () => {
    expect(props(dateContext({ required: true }), 'day')['aria-required']).toBe('true');
  });
});

describe('the root', () => {
  const root = (context: SegmentedFieldContext) => getSegmentedFieldProps(harness(context).state, context);

  it('is a group named by aria-label or aria-labelledby, with the class of the anatomy', () => {
    expect(root(dateContext({ ariaLabel: 'Birthday' })).root).toMatchObject({
      class: 'cck-date-field',
      role: 'group',
      id: 'f',
      'aria-label': 'Birthday',
    });
    expect(root(dateContext({ ariaLabel: 'Birthday' })).named).toBe(true);
    expect(root(dateContext()).named).toBe(false);
  });

  it('in a Form field it reports a group, takes the Label through aria-labelledby and the control id', () => {
    const parts = root(dateContext({ field: inField }));
    expect(parts.root['aria-labelledby']).toBe('ff-label');
    expect(parts.root.id).toBe('ff-control');
    expect(parts.control.group).toBe(true);
    expect(parts.named).toBe(true);
  });

  it('renders the ten facts as data-*', () => {
    const parts = root(
      dateContext({
        value: VALUE,
        disabled: true,
        readOnly: true,
        required: true,
        invalid: true,
        pending: true,
        touched: true,
        dirty: true,
        submitted: true,
        focused: true,
      }),
    );
    for (const name of [
      'data-disabled',
      'data-readonly',
      'data-required',
      'data-invalid',
      'data-pending',
      'data-touched',
      'data-dirty',
      'data-submitted',
      'data-focused',
      'data-filled',
    ] as const) {
      expect(parts.root[name], name).toBe('');
    }
    expect(parts.root['aria-disabled']).toBe('true');
  });

  it('sets data-invalid only when the invalid state shows, and data-focused while a segment has focus', () => {
    expect(root(dateContext({ invalid: true })).root['data-invalid']).toBeUndefined();
    expect(root(dateContext({ invalid: true, touched: true })).root['data-invalid']).toBe('');
    expect(root(dateContext({ max: '2026-01-01', value: VALUE, submitted: true })).root['data-invalid']).toBe('');
    const h = harness(dateContext());
    h.focus('day');
    expect(getSegmentedFieldProps(h.state, h.context).root['data-focused']).toBe('');
    expect(root(dateContext()).root['data-filled']).toBeUndefined();
  });

  it('gives the hidden input its name, text, disabled and required', () => {
    const parts = root(dateContext({ name: 'when', value: VALUE, required: true, disabled: true }));
    expect(parts.formInput).toEqual({ name: 'when', disabled: true, required: true, values: ['2026-12-05'] });
    expect(root(dateContext()).formInput.values).toEqual(['']);
  });
});
