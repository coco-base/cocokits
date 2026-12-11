import { formatNumber } from '@cocokits/cdk/i18n';
import { describe, expect, it, vi } from 'vitest';
import type { FormFieldControlContext } from '../../form-field';
import {
  DEFAULT_SLIDER_LABELS,
  getSliderProps,
  sliderAnatomy,
  sliderMeta,
  type SliderEvent,
  type SliderProps,
} from '../index';

const base = (over: Partial<SliderProps> = {}): SliderProps => ({ baseId: 's1', ...over });
const parts = (over: Partial<SliderProps> = {}, field?: FormFieldControlContext) =>
  getSliderProps(base(over), vi.fn(), field);

describe('anatomy and classes', () => {
  it('renders the part classes', () => {
    expect(sliderAnatomy.classes).toMatchObject({
      root: 'cck-slider',
      track: 'cck-slider__track',
      range: 'cck-slider__range',
      thumb: 'cck-slider__thumb',
      input: 'cck-slider__input',
      value: 'cck-slider__value',
    });
    const p = parts({ value: 5 });
    expect(p.root.class).toBe('cck-slider');
    expect(p.track.class).toBe('cck-slider__track');
    expect(p.range.class).toBe('cck-slider__range');
    expect(p.thumb(0).class).toBe('cck-slider__thumb');
    expect(p.input(0).class).toBe('cck-slider__input');
    expect(p.value.class).toBe('cck-slider__value');
  });

  it('emits only the data attributes the meta declares, per part', () => {
    const p = parts({
      value: [10, 20],
      disabled: true,
      readOnly: true,
      required: true,
      invalid: true,
      pending: true,
      touched: true,
      dirty: true,
      submitted: true,
      focused: true,
      gesture: { kind: 'pointer', thumb: 0, startValue: [10, 20], pointerId: 1 },
    });
    const dataOf = (props: object): string[] =>
      Object.entries(props)
        .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
        .map(([name]) => name);
    const declared = sliderMeta.dataAttrs;
    expect(dataOf(p.root).sort()).toEqual([...declared.root].sort());
    expect(dataOf(p.track).sort()).toEqual([...declared.track].sort());
    expect(dataOf(p.range).sort()).toEqual([...declared.range].sort());
    expect(dataOf(p.thumb(0)).sort()).toEqual([...declared.thumb].sort());
    expect(dataOf(p.value).sort()).toEqual([...declared.value].sort());
    expect(Object.keys(sliderMeta.dataAttrDetails ?? {}).sort()).toEqual(
      [...new Set(Object.values(declared).flat())].sort(),
    );
  });

  it('renders no theme or look attribute', () => {
    const names = Object.keys(parts({ value: [1, 2] }).root);
    expect(names.filter((name) => name.includes('size') || name.includes('color'))).toEqual([]);
  });
});

describe('the root', () => {
  it('always sets the orientation, horizontal by default (the meta default)', () => {
    expect(parts().root['data-orientation']).toBe(sliderMeta.dataAttrDetails?.['data-orientation']?.default);
    expect(parts().root['data-orientation']).toBe('horizontal');
    expect(parts({ orientation: 'vertical' }).root['data-orientation']).toBe('vertical');
    expect(parts({ orientation: 'vertical' }).track['data-orientation']).toBe('vertical');
  });

  it.each([
    { fact: 'disabled', attr: 'data-disabled' },
    { fact: 'readOnly', attr: 'data-readonly' },
    { fact: 'required', attr: 'data-required' },
    { fact: 'invalid', attr: 'data-invalid' },
    { fact: 'pending', attr: 'data-pending' },
    { fact: 'touched', attr: 'data-touched' },
    { fact: 'dirty', attr: 'data-dirty' },
    { fact: 'submitted', attr: 'data-submitted' },
    { fact: 'focused', attr: 'data-focused' },
  ] as const)('sets $attr only while $fact', ({ fact, attr }) => {
    expect(parts({ [fact]: true }).root[attr]).toBe('');
    expect(parts({ [fact]: false }).root[attr]).toBeUndefined();
    expect(parts().root[attr]).toBeUndefined();
  });

  it('is hidden with the hidden fact', () => {
    expect(parts({ hidden: true }).root.hidden).toBe(true);
    expect(parts().root.hidden).toBeUndefined();
  });

  it('has the group role only with two thumbs', () => {
    expect(parts({ value: 5 }).root.role).toBeUndefined();
    expect(parts({ value: [5, 6] }).root.role).toBe('group');
  });

  it('sets data-dragging on the root and the dragged thumb only', () => {
    const gesture = { kind: 'pointer', thumb: 1, startValue: [10, 20], pointerId: 1 } as const;
    const p = parts({ value: [10, 20], gesture });
    expect(p.root['data-dragging']).toBe('');
    expect(p.thumb(1)['data-dragging']).toBe('');
    expect(p.thumb(0)['data-dragging']).toBeUndefined();
    const native = parts({ value: 10, gesture: { kind: 'native', thumb: 0, startValue: 5 } });
    expect(native.root['data-dragging']).toBeUndefined();
  });

  it('shows the disabled fact on the parts', () => {
    const p = parts({ value: [1, 2], disabled: true });
    for (const part of [p.track, p.range, p.thumb(0), p.value]) expect(part['data-disabled']).toBe('');
  });
});

describe('geometry', () => {
  it('writes the three variables as percent of the scale and no other style', () => {
    const one = parts({ value: 25 });
    expect(one.thumb(0).style).toEqual({ '--slider-thumb-position': '25%' });
    expect(one.range.style).toEqual({ '--slider-range-start': '0%', '--slider-range-end': '25%' });
    const two = parts({ value: [20, 80] });
    expect(two.thumb(0).style).toEqual({ '--slider-thumb-position': '20%' });
    expect(two.thumb(1).style).toEqual({ '--slider-thumb-position': '80%' });
    expect(two.range.style).toEqual({ '--slider-range-start': '20%', '--slider-range-end': '80%' });
  });

  it('measures from min to max', () => {
    expect(parts({ value: 15, min: 10, max: 20 }).thumb(0).style['--slider-thumb-position']).toBe('50%');
    expect(parts({ value: 1, min: 0, max: 3, step: 0.5 }).thumb(0).style['--slider-thumb-position']).toBe('33.3333%');
  });

  it('positions the shown value, not the raw one', () => {
    expect(parts({ value: 250 }).thumb(0).style['--slider-thumb-position']).toBe('100%');
    expect(parts({ value: [80, 20] }).range.style).toEqual({
      '--slider-range-start': '20%',
      '--slider-range-end': '80%',
    });
  });

  it('marks the thumbs of a range start and end', () => {
    const two = parts({ value: [1, 2] });
    expect(two.thumb(0)['data-thumb']).toBe('start');
    expect(two.thumb(1)['data-thumb']).toBe('end');
    expect(parts({ value: 1 }).thumb(0)['data-thumb']).toBeUndefined();
  });
});

describe('the input', () => {
  it('is a native range input with the limits of its thumb (dependent limits)', () => {
    const two = parts({ value: [20, 80], min: 0, max: 100, step: 5, minStepsBetweenThumbs: 2 });
    expect(two.input(0)).toMatchObject({ type: 'range', min: 0, max: 70, step: 5, value: 20 });
    expect(two.input(1)).toMatchObject({ type: 'range', min: 30, max: 100, step: 5, value: 80 });
    expect(parts({ value: 5, min: 0, max: 10 }).input(0)).toMatchObject({ min: 0, max: 10, value: 5 });
  });

  it('keeps the limits equal to the neighbours after every change', () => {
    const p = parts({ value: [33, 61] });
    expect(p.input(0).max).toBe(61);
    expect(p.input(1).min).toBe(33);
  });

  it('uses the last grid point as the highest value', () => {
    expect(parts({ value: 0, min: 0, max: 10, step: 3 }).input(0).max).toBe(9);
  });

  it('carries disabled, orientation and read-only', () => {
    const p = parts({ value: 1, disabled: true, readOnly: true, orientation: 'vertical' }).input(0);
    expect(p.disabled).toBe(true);
    expect(p['aria-readonly']).toBe('true');
    expect(p['aria-orientation']).toBe('vertical');
    const plain = parts({ value: 1 }).input(0);
    expect(plain.disabled).toBeUndefined();
    expect(plain['aria-readonly']).toBeUndefined();
    expect(plain['aria-orientation']).toBeUndefined();
  });

  it('gates aria-invalid on touched or submitted', () => {
    expect(parts({ value: 1, invalid: true }).input(0)['aria-invalid']).toBeUndefined();
    expect(parts({ value: 1, invalid: true, touched: true }).input(0)['aria-invalid']).toBe('true');
    expect(parts({ value: 1, invalid: true, submitted: true }).input(0)['aria-invalid']).toBe('true');
    expect(parts({ value: [1, 2], invalid: true, touched: true }).input(1)['aria-invalid']).toBe('true');
  });

  it('puts name and form on the inputs; a thumb name wins', () => {
    const p = parts({ value: [1, 2], name: 'price', form: 'f1', thumbs: [undefined, { name: 'max' }] });
    expect(p.input(0)).toMatchObject({ name: 'price', form: 'f1' });
    expect(p.input(1)).toMatchObject({ name: 'max', form: 'f1' });
    expect(parts({ value: 1 }).input(0).name).toBeUndefined();
    expect(parts({ value: 1, name: '' }).input(0).name).toBeUndefined();
  });

  it('defaults the name from the control path', () => {
    expect(parts({ value: 1, controlPath: ['filters', 'volume'] }).input(0).name).toBe('filters.volume');
  });

  it('puts the describedby on the input for one thumb and on the root for a range', () => {
    const field: FormFieldControlContext = {
      ids: { control: 'c', feedback: 'f', label: 'l', hints: ['h1'], errors: ['e1'] },
    };
    const one = parts({ value: 1, ariaDescribedBy: 'mine' }, field);
    expect(one.input(0)['aria-describedby']).toBe('mine h1 e1');
    expect(one.root['aria-describedby']).toBeUndefined();
    const two = parts({ value: [1, 2], ariaDescribedBy: 'mine' }, field);
    expect(two.root['aria-describedby']).toBe('mine h1 e1');
    expect(two.input(0)['aria-describedby']).toBeUndefined();
  });
});

describe('ids', () => {
  it('derives the ids from the base id and joins them in the value part', () => {
    const two = parts({ value: [1, 2] });
    expect(two.inputIds).toEqual(['s1-input-0', 's1-input-1']);
    expect(two.input(0).id).toBe('s1-input-0');
    expect(two.input(1).id).toBe('s1-input-1');
    expect(two.value.for).toBe('s1-input-0 s1-input-1');
    expect(parts({ value: 1 }).value.for).toBe('s1-input-0');
  });

  it('gives the root id to the first input', () => {
    const two = parts({ value: [1, 2], id: 'mine' });
    expect(two.inputIds).toEqual(['mine', 's1-input-1']);
    expect(parts({ value: 1, id: 'mine' }).input(0).id).toBe('mine');
  });

  it('gives a thumb its own id', () => {
    expect(parts({ value: [1, 2], thumbs: [{ id: 'a' }, { id: 'b' }] }).inputIds).toEqual(['a', 'b']);
  });

  it('takes the control id of a field for one thumb only', () => {
    const field: FormFieldControlContext = { ids: { control: 'fld-control', feedback: 'f', label: 'l' } };
    expect(parts({ value: 1 }, field).input(0).id).toBe('fld-control');
    expect(parts({ value: [1, 2] }, field).input(0).id).toBe('s1-input-0');
  });

  it('writes the live region off', () => {
    expect(parts({ value: 1 }).value['aria-live']).toBe('off');
  });
});

describe('names', () => {
  it('names the thumbs of a range Minimum and Maximum unless the author did', () => {
    const p = parts({ value: [1, 2], thumbs: [undefined, { ariaLabel: 'Highest price' }] });
    expect(p.input(0)['aria-label']).toBe('Minimum');
    expect(p.input(1)['aria-label']).toBe('Highest price');
    const labelled = parts({ value: [1, 2], thumbs: [{ ariaLabelledBy: 'x' }] });
    expect(labelled.input(0)['aria-label']).toBeUndefined();
    expect(labelled.input(0)['aria-labelledby']).toBe('x');
    expect(labelled.input(1)['aria-label']).toBe('Maximum');
  });

  it('uses the labels of the config for the default names', () => {
    const p = parts({ value: [1, 2], labels: { minimum: 'Von', maximum: 'Bis' } });
    expect(p.input(0)['aria-label']).toBe('Von');
    expect(p.input(1)['aria-label']).toBe('Bis');
  });

  it('gives a single thumb the root name or its own', () => {
    expect(parts({ value: 1, ariaLabel: 'Volume' }).input(0)['aria-label']).toBe('Volume');
    expect(parts({ value: 1, ariaLabelledBy: 'lbl' }).input(0)['aria-labelledby']).toBe('lbl');
    expect(parts({ value: 1, ariaLabel: 'Volume', thumbs: [{ ariaLabel: 'Own' }] }).input(0)['aria-label']).toBe('Own');
    expect(parts({ value: 1 }).input(0)['aria-label']).toBeUndefined();
    expect(parts({ value: 1, ariaLabel: 'Volume' }).root['aria-label']).toBeUndefined();
  });

  it('names the group of a range by the author or the field Label', () => {
    expect(parts({ value: [1, 2], ariaLabel: 'Price' }).root['aria-label']).toBe('Price');
    expect(parts({ value: [1, 2], ariaLabelledBy: 'lbl' }).root['aria-labelledby']).toBe('lbl');
    const field: FormFieldControlContext = { ids: { control: 'c', feedback: 'f', label: 'fld-label' }, hasLabel: true };
    expect(parts({ value: [1, 2] }, field).root['aria-labelledby']).toBe('fld-label');
    expect(parts({ value: [1, 2], ariaLabel: 'Price' }, field).root['aria-labelledby']).toBeUndefined();
    expect(parts({ value: 1 }, field).root['aria-labelledby']).toBeUndefined();
  });
});

describe('value text', () => {
  it('formats with formatNumber', () => {
    const format = { style: 'currency', currency: 'EUR' } as const;
    const en = parts({ value: 1234.5, min: 0, max: 5000, step: 0.5, format, locale: 'en-US' });
    const de = parts({ value: 1234.5, min: 0, max: 5000, step: 0.5, format, locale: 'de-DE' });
    expect(en.valueText).toBe(formatNumber(1234.5, 'en-US', format));
    expect(de.valueText).toBe(formatNumber(1234.5, 'de-DE', format));
    expect(en.valueText).not.toBe(de.valueText);
    expect(en.input(0)['aria-valuetext']).toBe(en.valueText);
  });

  it('shows the plain number for the locale without a format', () => {
    expect(parts({ value: 1234, max: 5000 }).valueText).toBe('1,234');
    expect(parts({ value: 1234, max: 5000, locale: 'de-DE' }).valueText).toBe('1.234');
  });

  it('writes aria-valuetext only with a format or an author text', () => {
    expect(parts({ value: 5 }).input(0)['aria-valuetext']).toBeUndefined();
    expect(parts({ value: 0.05, format: { style: 'percent' }, max: 1, step: 0.01 }).input(0)['aria-valuetext']).toBe(
      '5%',
    );
    const own = parts({ value: 5, format: { style: 'percent' }, thumbs: [{ ariaValueText: 'five' }] });
    expect(own.input(0)['aria-valuetext']).toBe('five');
    expect(parts({ value: 5, thumbs: [{ ariaValueText: 'five' }] }).input(0)['aria-valuetext']).toBe('five');
  });

  it('formats each thumb of a range for its own aria-valuetext', () => {
    const p = parts({ value: [20, 80], format: { style: 'unit', unit: 'percent' } });
    expect(p.input(0)['aria-valuetext']).toBe(formatNumber(20, 'en-US', { style: 'unit', unit: 'percent' }));
    expect(p.input(1)['aria-valuetext']).toBe(formatNumber(80, 'en-US', { style: 'unit', unit: 'percent' }));
  });

  it('uses labels.range for a range, "20 – 80" by default', () => {
    expect(parts({ value: [20, 80] }).valueText).toBe('20 – 80');
    expect(DEFAULT_SLIDER_LABELS.range('a', 'b')).toBe('a – b');
    expect(parts({ value: [20, 80], labels: { range: (a, b) => `${a} to ${b}` } }).valueText).toBe('20 to 80');
  });

  it('keeps the other default labels when one key is set', () => {
    const p = parts({ value: [1, 2], labels: { range: () => 'x' } });
    expect(p.input(0)['aria-label']).toBe('Minimum');
  });
});

describe('the field', () => {
  it('reports the id of the input of one thumb and no group', () => {
    const field: FormFieldControlContext = { ids: { control: 'fld-control', feedback: 'f', label: 'l' } };
    const control = parts({ value: 1 }, field).control;
    expect(control.id).toBe('fld-control');
    expect(control.group).toBeUndefined();
    expect(control.filled).toBe(true);
  });

  it('reports a range as a group', () => {
    const control = parts({ value: [1, 2], invalid: true }).control;
    expect(control.group).toBe(true);
    expect(control.id).toBeUndefined();
    expect(control.invalid).toBe(true);
  });

  it('merges the facts of the field by OR', () => {
    const field: FormFieldControlContext = { state: { disabled: true, readOnly: true, required: true, invalid: true } };
    const p = parts({ value: 1 }, field);
    expect(p.root['data-disabled']).toBe('');
    expect(p.root['data-readonly']).toBe('');
    expect(p.input(0).disabled).toBe(true);
    expect(p.control).toMatchObject({ disabled: true, readOnly: true, required: true, invalid: true });
  });
});

describe('issues and the shown value', () => {
  it('shows the normalised value', () => {
    expect(parts({ value: [80, 20] }).shown).toEqual([20, 80]);
    expect(parts({ value: [80, 20] }).input(0).value).toBe(20);
    expect(parts({ value: [80, 20] }).count).toBe(2);
    expect(parts({ value: 4, step: 5 }).shown).toBe(5);
    expect(parts().shown).toBe(0);
  });

  it('collects the issues of the scale and the value', () => {
    expect(parts({ value: 1 }).issues).toEqual([]);
    const p = parts({ value: [1, 2, 3] as unknown as [number, number], max: 0 });
    expect(p.issues.map((issue) => issue.level).sort()).toEqual(['error', 'warning']);
  });

  it.each([
    { name: 'a pair with one thumb', value: [1, 2], count: 1 },
    { name: 'a number with two thumbs', value: 5, count: 2 },
    { name: 'a pair with three thumbs', value: [1, 2], count: 3 },
    { name: 'a pair with no thumb', value: [1, 2], count: 0 },
  ] as const)('reports $name as an error that names the fix', ({ value, count }) => {
    const [issue] = parts({ value, thumbCount: count }).issues;
    expect(issue?.level).toBe('error');
    expect(issue?.message).toContain('thumb');
  });

  it('reports nothing when the thumbs match the value or are not counted', () => {
    expect(parts({ value: [1, 2], thumbCount: 2 }).issues).toEqual([]);
    expect(parts({ value: 1, thumbCount: 1 }).issues).toEqual([]);
    expect(parts({ value: [1, 2] }).issues).toEqual([]);
  });
});

describe('the handlers', () => {
  const keyEvent = (init: Partial<KeyboardEvent> & { key: string }): KeyboardEvent => {
    let prevented = init.defaultPrevented ?? false;
    return {
      shiftKey: false,
      ctrlKey: false,
      altKey: false,
      metaKey: false,
      isComposing: false,
      ...init,
      get defaultPrevented() {
        return prevented;
      },
      preventDefault: () => {
        prevented = true;
      },
    } as unknown as KeyboardEvent;
  };

  it('prevents the default of a handled key and sends it', () => {
    const send = vi.fn<(event: SliderEvent) => void>();
    const event = keyEvent({ key: 'ArrowRight', shiftKey: true });
    getSliderProps(base({ value: [1, 2] }), send)
      .input(1)
      .onKeyDown(event);
    expect(event.defaultPrevented).toBe(true);
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'THUMB.KEY_DOWN', thumb: 1, key: 'ArrowRight', shiftKey: true }),
    );
  });

  it('respects a consumer that already prevented the event', () => {
    const send = vi.fn();
    getSliderProps(base({ value: 1 }), send)
      .input(0)
      .onKeyDown(keyEvent({ key: 'ArrowRight', defaultPrevented: true }));
    expect(send).not.toHaveBeenCalled();
  });

  it.each([{ key: 'Tab' }, { key: 'a' }, { key: 'ArrowRight', ctrlKey: true }])('leaves $key alone', (init) => {
    const send = vi.fn();
    const event = keyEvent(init);
    getSliderProps(base({ value: 1 }), send)
      .input(0)
      .onKeyDown(event);
    expect(event.defaultPrevented).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it('prevents a handled key on a read-only slider so the browser does not move it', () => {
    const send = vi.fn();
    const event = keyEvent({ key: 'ArrowRight' });
    getSliderProps(base({ value: 1, readOnly: true }), send)
      .input(0)
      .onKeyDown(event);
    expect(event.defaultPrevented).toBe(true);
  });

  it('sends the native input and change events', () => {
    const send = vi.fn<(event: SliderEvent) => void>();
    const p = getSliderProps(base({ value: [1, 2] }), send);
    const target = { value: '7' };
    p.input(1).onInput({ target } as unknown as Event);
    p.input(0).onChange({} as Event);
    expect(send).toHaveBeenNthCalledWith(1, expect.objectContaining({ type: 'INPUT.INPUT', thumb: 1, value: 7 }));
    expect(send).toHaveBeenNthCalledWith(2, expect.objectContaining({ type: 'INPUT.CHANGE', thumb: 0 }));
  });
});

describe('purity', () => {
  it('gives the same result twice and never calls send while computing', () => {
    const send = vi.fn();
    const state = base({ value: [20, 80], format: { style: 'percent' }, max: 1, step: 0.01 });
    const a = getSliderProps(state, send);
    const b = getSliderProps(state, send);
    expect(a.root).toEqual(b.root);
    expect(a.valueText).toBe(b.valueText);
    expect(send).not.toHaveBeenCalled();
  });
});
