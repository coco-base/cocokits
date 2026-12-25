import { describe, expect, it } from 'vitest';
import { getFieldSegments } from '../../date-field';
import type { TimePickerProps } from '../index';
import { event, must, opened, partsOf, picker } from './fixtures';

const FIELD = { ids: { control: 'field-control', feedback: 'field-feedback', label: 'field-label' }, hasLabel: true };
const dataKeys = (props: object): string[] =>
  Object.entries(props)
    .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
    .map(([name]) => name)
    .sort();

describe('root', () => {
  it('is a group with the class, the id and data-state', () => {
    const { root } = partsOf(picker()).parts;
    expect(root).toMatchObject({ class: 'cck-time-picker', role: 'group', id: 'tp', 'data-state': 'closed' });
    expect(partsOf(opened()).parts.root['data-state']).toBe('open');
  });

  it('renders the facts of the control, each only while true', () => {
    expect(dataKeys(partsOf(picker()).parts.root)).toEqual(['data-state']);
    const facts = partsOf(
      picker({
        disabled: true,
        required: true,
        invalid: true,
        pending: true,
        touched: true,
        dirty: true,
        submitted: true,
        focused: true,
      }),
    ).parts.root;
    expect(dataKeys(facts)).toEqual(
      [
        'data-disabled',
        'data-required',
        'data-invalid',
        'data-pending',
        'data-touched',
        'data-dirty',
        'data-submitted',
        'data-focused',
        'data-state',
      ].sort(),
    );
  });

  it('is filled while the value is not null, and read only shows its fact', () => {
    const state = picker({ value: new Date(2026, 11, 5, 9, 30), readOnly: true });
    expect(dataKeys(partsOf(state).parts.root)).toEqual(['data-filled', 'data-readonly', 'data-state']);
  });

  it('is focused while a segment has focus', () => {
    const base = picker();
    const state = picker({}, { segments: { ...base.segments, focused: 'hour' } });
    expect(partsOf(state).parts.root['data-focused']).toBe('');
  });

  it('takes the control id of a Form field, and the author id wins', () => {
    expect(partsOf(picker({ field: FIELD })).parts.root.id).toBe('field-control');
    expect(partsOf(picker({ field: FIELD, id: 'mine' })).parts.root.id).toBe('mine');
  });

  it('is named by the Label of the Form field, else the author', () => {
    expect(partsOf(picker({ field: FIELD })).parts.root['aria-labelledby']).toBe('field-label');
    expect(partsOf(picker({ ariaLabel: 'Start' })).parts.root['aria-label']).toBe('Start');
    expect(partsOf(picker({ ariaLabelledBy: 'x y' })).parts.root['aria-labelledby']).toBe('x y');
    expect(partsOf(picker()).parts.named).toBe(false);
    expect(partsOf(picker({ ariaLabel: 'Start' })).parts.named).toBe(true);
  });
});

describe('segments', () => {
  it('are the engine segments with the class of this block', () => {
    const { parts } = partsOf(picker({ locale: 'en-US', value: new Date(2026, 11, 5, 14, 5) }));
    expect(parts.segments.map((segment) => segment.type)).toEqual([
      'hour',
      'literal',
      'minute',
      'literal',
      'dayPeriod',
    ]);
    expect(parts.segments.map((segment) => segment.text)).toEqual(['2', ':', '05', ' ', 'PM']);
    const props = parts.segment(must(parts.segments[0]));
    expect(props).toMatchObject({ class: 'cck-time-picker__segment', 'data-type': 'hour', role: 'spinbutton' });
    expect(parts.segment(must(parts.segments[1]))).toMatchObject({ 'data-type': 'literal', 'aria-hidden': 'true' });
  });

  it('follow granularity and hour cycle', () => {
    const types = (props: Partial<TimePickerProps>) =>
      partsOf(picker(props)).parts.segments.flatMap((segment) => (segment.type === 'literal' ? [] : [segment.type]));
    expect(types({ locale: 'de-DE' })).toEqual(['hour', 'minute']);
    expect(types({ locale: 'de-DE', granularity: 'second' })).toEqual(['hour', 'minute', 'second']);
    expect(types({ locale: 'de-DE', granularity: 'hour' })).toEqual(['hour']);
    expect(types({ locale: 'de-DE', hourCycle: 12 })).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(types({ locale: 'en-US', hourCycle: 24 })).toEqual(['hour', 'minute']);
  });

  it('use the texts of the Time field config for the placeholders', () => {
    const { parts } = partsOf(picker({ locale: 'de-DE', segmentLabels: { hourPlaceholder: 'hh' } }));
    expect(parts.segments[0]?.text).toBe('hh');
  });

  it('are the same list the engine gives for the same state', () => {
    const state = picker({ locale: 'de-DE', value: new Date(2026, 11, 5, 9, 30) });
    expect(partsOf(state).parts.segments).toEqual(getFieldSegments(state.segments, state.context));
  });
});

describe('trigger', () => {
  it('is a combobox button with its state', () => {
    const { trigger } = partsOf(picker()).parts;
    expect(trigger).toMatchObject({
      class: 'cck-time-picker__trigger',
      id: 'tp-trigger',
      type: 'button',
      role: 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': 'false',
      'data-state': 'closed',
    });
    expect(trigger['aria-controls']).toBeUndefined();
    expect(trigger['aria-activedescendant']).toBeUndefined();
    expect(trigger.disabled).toBeUndefined();
  });

  it('has aria-controls while the list is in the document, closed with an exit animation too', () => {
    expect(partsOf(opened()).parts.trigger['aria-controls']).toBe('tp-content');
    expect(partsOf(picker({}, { mounted: true })).parts.trigger['aria-controls']).toBe('tp-content');
    expect(partsOf(picker({}, { mounted: true })).parts.trigger['aria-expanded']).toBe('false');
  });

  it('names the highlighted option only while open', () => {
    const props = { locale: 'de-DE', min: '09:00', max: '10:00' };
    const state = opened(props, { highlighted: '09-30-00' });
    expect(partsOf(state).parts.trigger['aria-activedescendant']).toBe('tp-option-09-30-00');
    expect(partsOf(state).parts.option(must(state.items[1])).id).toBe('tp-option-09-30-00');
    expect(partsOf(picker(props, { highlighted: '09-30-00' })).parts.trigger['aria-activedescendant']).toBeUndefined();
    expect(partsOf(opened(props)).parts.trigger['aria-activedescendant']).toBeUndefined();
    expect(partsOf(opened(props, { highlighted: 'gone' })).parts.trigger['aria-activedescendant']).toBeUndefined();
  });

  it.each<{ by: string; props: Partial<TimePickerProps> }>([
    { by: 'disabled', props: { disabled: true } },
    { by: 'read only', props: { readOnly: true } },
    { by: 'disabled by the Form field', props: { field: { ...FIELD, state: { disabled: true } } } },
  ])('is natively disabled while $by', ({ props }) => {
    expect(partsOf(picker(props)).parts.trigger.disabled).toBe(true);
  });

  describe('name', () => {
    it('is the label text alone with nothing naming the picker', () => {
      expect(partsOf(picker()).parts.trigger).toMatchObject({ 'aria-label': 'Choose time' });
      expect(partsOf(picker()).parts.trigger['aria-labelledby']).toBeUndefined();
    });

    it('is itself plus the label ids with label ids on the root', () => {
      const { trigger } = partsOf(picker({ ariaLabelledBy: 'lbl' })).parts;
      expect(trigger['aria-labelledby']).toBe('tp-trigger lbl');
      expect(trigger['aria-label']).toBe('Choose time');
      expect(partsOf(picker({ field: FIELD })).parts.trigger['aria-labelledby']).toBe(
        'field-control-trigger field-label',
      );
    });

    it('is the text, then the aria-label of the root with only an aria-label', () => {
      const { trigger } = partsOf(picker({ ariaLabel: 'Start time' })).parts;
      expect(trigger['aria-label']).toBe('Choose time, Start time');
      expect(trigger['aria-labelledby']).toBeUndefined();
    });

    it('takes the label text from labels, and an empty aria-label counts as none', () => {
      expect(partsOf(picker({ labels: { trigger: 'Pick' }, ariaLabel: '' })).parts.trigger['aria-label']).toBe('Pick');
    });
  });
});

describe('content and options', () => {
  const props = { locale: 'de-DE', min: '09:00', max: '10:00', value: new Date(2026, 11, 5, 9, 30) };

  it('is a listbox with its state, side and align', () => {
    expect(partsOf(opened(props)).parts.content).toMatchObject({
      class: 'cck-time-picker__content',
      id: 'tp-content',
      role: 'listbox',
      'data-state': 'open',
      'data-side': 'bottom',
      'data-align': 'start',
    });
    expect(partsOf(opened({ ...props, side: 'top', align: 'end' })).parts.content).toMatchObject({
      'data-side': 'top',
      'data-align': 'end',
    });
  });

  it.each<{ source: string; extra: Partial<TimePickerProps>; labelledBy?: string; label?: string }>([
    { source: 'the label ids of the root', extra: { ariaLabelledBy: 'lbl' }, labelledBy: 'lbl' },
    { source: 'the Label of the Form field', extra: { field: FIELD }, labelledBy: 'field-label' },
    { source: 'the aria-label of the root', extra: { ariaLabel: 'Start' }, label: 'Start' },
    { source: 'nothing', extra: {} },
  ])('is named by $source', ({ extra, labelledBy, label }) => {
    const { content } = partsOf(opened({ ...props, ...extra })).parts;
    expect(content['aria-labelledby']).toBe(labelledBy);
    expect(content['aria-label']).toBe(label);
  });

  it('is no tab stop', () => {
    expect(partsOf(opened(props)).parts.content.tabindex).toBe(-1);
    expect(partsOf(picker(props)).parts.content.tabindex).toBe(-1);
  });

  it('keeps focus where it is on a press', () => {
    const { content } = partsOf(opened(props)).parts;
    const down = new Event('mousedown', { cancelable: true });
    content.onMouseDown(down);
    expect(down.defaultPrevented).toBe(true);
  });

  it('marks the selected, highlighted and disabled option', () => {
    const state = opened(
      { ...props, optionConfig: ({ label }) => ({ disabled: label === '10:00' }) },
      { highlighted: '09-00-00' },
    );
    const { parts } = partsOf(state);
    const [first, second, third] = state.items.map((item) => parts.option(item));
    expect(first).toMatchObject({
      class: 'cck-time-picker__option',
      role: 'option',
      'aria-selected': 'false',
      'data-highlighted': '',
    });
    expect(dataKeys(must(first))).toEqual(['data-highlighted']);
    expect(second).toMatchObject({ 'aria-selected': 'true', 'data-selected': '' });
    expect(dataKeys(must(second))).toEqual(['data-selected']);
    expect(third).toMatchObject({ 'aria-selected': 'false', 'aria-disabled': 'true', 'data-disabled': '' });
  });

  it('selects the first option equal to the value at the granularity only', () => {
    const state = opened({ ...props, value: new Date(2026, 11, 5, 9, 45), granularity: 'hour' });
    const selected = state.items.map((item) => partsOf(state).parts.option(item)['aria-selected']);
    expect(selected).toEqual(['true', 'false', 'false']);
  });

  it('selects nothing for a null value or one between options at the minute', () => {
    const none = (value: Date | null) => {
      const state = opened({ ...props, value });
      return state.items.map((item) => partsOf(state).parts.option(item)['aria-selected']);
    };
    expect(none(null)).toEqual(['false', 'false', 'false']);
    expect(none(new Date(2026, 11, 5, 9, 45))).toEqual(['false', 'false', 'false']);
  });

  it('sends the option events', () => {
    const state = opened(props);
    const { parts, sent } = partsOf(state);
    const option = parts.option(must(state.items[0]));
    option.onClick(event);
    option.onPointerMove(event);
    expect(sent.map((entry) => entry.type)).toEqual(['OPTION.CLICK', 'OPTION.POINTER_MOVE']);
  });

  it('does not send for a disabled option', () => {
    const state = opened({ ...props, optionConfig: () => ({ disabled: true }) });
    const { parts, sent } = partsOf(state);
    const option = parts.option(must(state.items[0]));
    option.onClick(event);
    option.onPointerMove(event);
    expect(sent).toEqual([]);
  });

  it('has the decorative parts', () => {
    const { parts } = partsOf(picker());
    expect(parts.field).toEqual({ class: 'cck-time-picker__field' });
    expect(parts.triggerIcon).toEqual({ class: 'cck-time-picker__trigger-icon', 'aria-hidden': 'true' });
    expect(parts.optionContent).toEqual({ class: 'cck-time-picker__option-content' });
    expect(parts.optionIndicator).toEqual({ class: 'cck-time-picker__option-indicator', 'aria-hidden': 'true' });
  });
});

describe('handlers', () => {
  it('a press on the trigger sends one event unless vetoed', () => {
    const { parts, sent } = partsOf(picker());
    parts.trigger.onClick(event);
    const vetoed = new Event('click', { cancelable: true });
    vetoed.preventDefault();
    parts.trigger.onClick(vetoed);
    expect(sent.map((entry) => entry.type)).toEqual(['TRIGGER.CLICK']);
  });

  it('a press on a disabled or read-only trigger sends nothing', () => {
    for (const extra of [{ disabled: true }, { readOnly: true }]) {
      const { parts, sent } = partsOf(picker(extra));
      parts.trigger.onClick(event);
      expect(sent).toEqual([]);
    }
  });

  it('prevents the click a Space key up would raise', () => {
    const { parts } = partsOf(picker());
    const space = Object.assign(new Event('keyup', { cancelable: true }), { key: ' ' }) as unknown as KeyboardEvent;
    parts.trigger.onKeyUp(space);
    expect(space.defaultPrevented).toBe(true);
    const other = Object.assign(new Event('keyup', { cancelable: true }), { key: 'a' }) as unknown as KeyboardEvent;
    parts.trigger.onKeyUp(other);
    expect(other.defaultPrevented).toBe(false);
  });
});

describe('form', () => {
  it('carries the value as HH:mm, or HH:mm:ss with seconds, or an empty text', () => {
    const value = new Date(2026, 11, 5, 9, 5, 7);
    expect(partsOf(picker({ value, name: 'start' })).parts.formInput).toMatchObject({
      name: 'start',
      values: ['09:05'],
    });
    expect(partsOf(picker({ value, granularity: 'second' })).parts.formInput.values).toEqual(['09:05:07']);
    expect(partsOf(picker()).parts.formInput.values).toEqual(['']);
  });

  it('carries disabled and required, and reports to the Form field as a group', () => {
    const { formInput, control } = partsOf(picker({ disabled: true, required: true })).parts;
    expect(formInput).toMatchObject({ disabled: true, required: true });
    expect(control.group).toBe(true);
  });

  it('keeps the value of a half-filled field', () => {
    const base = picker({ locale: 'de-DE', value: new Date(2026, 11, 5, 9, 30) });
    const state = picker(
      { locale: 'de-DE', value: new Date(2026, 11, 5, 9, 30) },
      {
        segments: { ...base.segments, numbers: { hour: 9 }, incomplete: true },
      },
    );
    expect(partsOf(state).parts.formInput.values).toEqual(['09:30']);
    expect(state.value?.hour).toBe(9);
  });
});

describe('labels and diagnostics', () => {
  it('has the default trigger label', () => {
    expect(picker().labels).toEqual({ trigger: 'Choose time' });
    expect(picker({ labels: {} }).labels).toEqual({ trigger: 'Choose time' });
  });

  it('says nothing for a plain picker', () => {
    expect(picker().diagnostics).toEqual([]);
    expect(picker({ interval: '30s', min: '09:00', max: '10:00' }).diagnostics).toEqual([]);
  });

  it('warns once for a generated list of more than 1440 options', () => {
    const { diagnostics } = picker({ interval: '30s' });
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({ level: 'warning' });
    expect(diagnostics[0]?.message).toMatch(/^CocoKits: /);
    expect(picker({ interval: '60s' }).diagnostics).toEqual([]);
  });

  it('reports an error for options and interval together', () => {
    const { diagnostics } = picker({ interval: '15m', options: [{ value: '09:00', label: 'x' }] });
    expect(diagnostics.map((entry) => entry.level)).toEqual(['error']);
  });

  it('reports an error for an empty options list', () => {
    const { diagnostics } = picker({ options: [] });
    expect(diagnostics.map((entry) => entry.level)).toEqual(['error']);
    expect(diagnostics[0]?.message).toMatch(/^CocoKits: /);
  });

  it('counts no warning for the config interval while the options are given', () => {
    expect(picker({ fallbackInterval: '15m', options: [{ value: '09:00', label: 'x' }] }).diagnostics).toEqual([]);
  });
});

describe('the trigger in a Form field that is read only or disabled', () => {
  it.each<{ by: string; extra: Partial<TimePickerProps> }>([
    { by: 'disabled', extra: { field: { state: { disabled: true } } } },
    { by: 'read only', extra: { field: { state: { readOnly: true } } } },
  ])('$by: is disabled and a press sends nothing', ({ extra }) => {
    const { parts, sent } = partsOf(picker(extra));
    expect(parts.trigger.disabled).toBe(true);
    parts.trigger.onClick(new Event('click', { cancelable: true }));
    expect(sent).toEqual([]);
  });
});
