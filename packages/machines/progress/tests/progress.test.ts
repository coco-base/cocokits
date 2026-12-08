import { describe, expect, it } from 'vitest';
import { formatNumber } from '@cocokits/cdk/i18n';
import {
  PROGRESS_NAME_WARNING,
  getProgressProps,
  getProgressValueText,
  progressAnatomy,
  progressMeta,
  type ProgressStatus,
} from '../index';

describe('anatomy and meta', () => {
  it('has the classes of the spec', () => {
    expect(progressAnatomy.classes).toEqual({
      root: 'cck-progress',
      track: 'cck-progress__track',
      indicator: 'cck-progress__indicator',
      label: 'cck-progress__label',
      value: 'cck-progress__value',
    });
  });

  it('names span as the default element of the five parts', () => {
    expect(progressMeta.defaultElements).toEqual({
      root: 'span',
      track: 'span',
      indicator: 'span',
      label: 'span',
      value: 'span',
    });
  });

  it('puts the progressbar role on the root only', () => {
    expect(progressMeta.roles).toEqual({ root: 'progressbar', track: null, indicator: null, label: null, value: null });
  });

  it('has no keyboard row and no pattern link to a widget', () => {
    expect(progressMeta.keyboard).toEqual([]);
  });

  it('declares every data attribute the parts emit, with its detail', () => {
    const names = ['data-indeterminate', 'data-complete'];
    for (const part of Object.values(progressMeta.dataAttrs)) expect(part).toEqual(names);
    expect(Object.keys(progressMeta.dataAttrDetails ?? {}).sort()).toEqual([...names].sort());
  });
});

interface StatusRow {
  readonly name: string;
  readonly input: { value?: number | string | null | undefined; min?: number | null; max?: number | null };
  readonly status: ProgressStatus;
  readonly now: number | undefined;
  readonly percent: string | undefined;
  readonly min: number;
  readonly max: number;
  readonly warnings: number;
}

const rows: readonly StatusRow[] = [
  {
    name: 'nothing',
    input: {},
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 0,
  },
  {
    name: 'undefined',
    input: { value: undefined },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 0,
  },
  {
    name: 'null',
    input: { value: null },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 0,
  },
  { name: '0', input: { value: 0 }, status: 'progressing', now: 0, percent: '0%', min: 0, max: 100, warnings: 0 },
  { name: '42', input: { value: 42 }, status: 'progressing', now: 42, percent: '42%', min: 0, max: 100, warnings: 0 },
  {
    name: 'a numeric text',
    input: { value: '42' },
    status: 'progressing',
    now: 42,
    percent: '42%',
    min: 0,
    max: 100,
    warnings: 0,
  },
  {
    name: '30 on 20 to 60',
    input: { value: 30, min: 20, max: 60 },
    status: 'progressing',
    now: 30,
    percent: '25%',
    min: 20,
    max: 60,
    warnings: 0,
  },
  {
    name: '1 on 0 to 3',
    input: { value: 1, max: 3 },
    status: 'progressing',
    now: 1,
    percent: '33.333%',
    min: 0,
    max: 3,
    warnings: 0,
  },
  { name: 'max', input: { value: 100 }, status: 'complete', now: 100, percent: '100%', min: 0, max: 100, warnings: 0 },
  {
    name: 'above max',
    input: { value: 150 },
    status: 'complete',
    now: 100,
    percent: '100%',
    min: 0,
    max: 100,
    warnings: 0,
  },
  {
    name: 'below min',
    input: { value: -5 },
    status: 'progressing',
    now: 0,
    percent: '0%',
    min: 0,
    max: 100,
    warnings: 0,
  },
  {
    name: 'NaN',
    input: { value: Number.NaN },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 1,
  },
  {
    name: 'Infinity',
    input: { value: Number.POSITIVE_INFINITY },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 1,
  },
  {
    name: 'a text that is no number',
    input: { value: 'soon' },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 1,
  },
  {
    name: 'an empty text',
    input: { value: '' },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 1,
  },
  {
    name: 'max below min',
    input: { value: 50, min: 10, max: 5 },
    status: 'progressing',
    now: 50,
    percent: '40%',
    min: 10,
    max: 110,
    warnings: 1,
  },
  {
    name: 'max equal to min',
    input: { value: 10, min: 10, max: 10 },
    status: 'progressing',
    now: 10,
    percent: '0%',
    min: 10,
    max: 110,
    warnings: 1,
  },
  {
    name: 'min not finite',
    input: { value: 50, min: Number.NaN },
    status: 'progressing',
    now: 50,
    percent: '50%',
    min: 0,
    max: 100,
    warnings: 1,
  },
  {
    name: 'max not finite',
    input: { value: 50, min: 20, max: Number.POSITIVE_INFINITY },
    status: 'progressing',
    now: 50,
    percent: '30%',
    min: 20,
    max: 120,
    warnings: 1,
  },
  {
    name: 'a bad range and a bad value',
    input: { value: 'x', max: 0 },
    status: 'indeterminate',
    now: undefined,
    percent: undefined,
    min: 0,
    max: 100,
    warnings: 2,
  },
];

describe('getProgressProps status and geometry', () => {
  it.each(rows)('$name', ({ input, status, now, percent, min, max, warnings }) => {
    const props = getProgressProps({ id: 'p', ...input });
    expect(props.status).toBe(status);
    expect(props.warnings).toHaveLength(warnings);
    const { root } = props;
    expect(root['aria-valuenow']).toBe(now);
    expect(root['aria-valuemin']).toBe(min);
    expect(root['aria-valuemax']).toBe(max);
    expect(root.style).toEqual(percent === undefined ? undefined : { '--progress-percent': percent });
    const indeterminate = status === 'indeterminate' ? '' : undefined;
    const complete = status === 'complete' ? '' : undefined;
    for (const part of [props.root, props.track, props.indicator, props.label, props.value]) {
      expect(part['data-indeterminate']).toBe(indeterminate);
      expect(part['data-complete']).toBe(complete);
    }
  });

  it('never renders "false" for a data attribute', () => {
    expect(JSON.stringify(getProgressProps({ id: 'p', value: 10 }))).not.toContain('"false"');
  });

  it('is pure: the same input gives the same result', () => {
    expect(getProgressProps({ id: 'p', value: 7 })).toEqual(getProgressProps({ id: 'p', value: 7 }));
  });
});

describe('getProgressProps parts', () => {
  it('gives the root its class, id, role and no other aria than the value and name', () => {
    const { root } = getProgressProps({ id: 'p', value: 42, valueText: '42%' });
    expect(root.class).toBe('cck-progress');
    expect(root.id).toBe('p');
    expect(root.role).toBe('progressbar');
    expect(root['aria-valuetext']).toBe('42%');
  });

  it('leaves aria-valuetext out when there is no text', () => {
    expect(getProgressProps({ id: 'p', value: 42 }).root['aria-valuetext']).toBeUndefined();
    expect(getProgressProps({ id: 'p', valueText: '' }).root['aria-valuetext']).toBeUndefined();
  });

  it('gives the other parts a class and no role', () => {
    const props = getProgressProps({ id: 'p', value: 1 });
    expect(props.track.class).toBe('cck-progress__track');
    expect(props.indicator.class).toBe('cck-progress__indicator');
    expect(props.label.class).toBe('cck-progress__label');
    expect(props.value.class).toBe('cck-progress__value');
    for (const part of [props.track, props.indicator, props.label, props.value])
      expect(part).not.toHaveProperty('role');
  });

  it('hides the value part from assistive technology and carries the text', () => {
    const { value } = getProgressProps({ id: 'p', value: 42, valueText: '42%' });
    expect(value['aria-hidden']).toBe('true');
    expect(value.text).toBe('42%');
    expect(getProgressProps({ id: 'p' }).value.text).toBe('');
  });
});

describe('getProgressProps name', () => {
  const name = (input: {
    ariaLabel?: string;
    ariaLabelledby?: string;
  }): { label: string | undefined; by: string | undefined } => {
    const { root } = getProgressProps({ id: 'p', value: 1, ...input });
    return { label: root['aria-label'], by: root['aria-labelledby'] };
  };

  it('points at the label part when the author names nothing', () => {
    const props = getProgressProps({ id: 'p', value: 1 });
    expect(props.label.id).toBe('p-label');
    expect(props.root['aria-labelledby']).toBe('p-label');
    expect(props.root['aria-label']).toBeUndefined();
  });

  it('keeps the author aria-label and writes no aria-labelledby', () => {
    expect(name({ ariaLabel: 'Storage' })).toEqual({ label: 'Storage', by: undefined });
  });

  it('keeps the author aria-labelledby over the label part', () => {
    expect(name({ ariaLabelledby: 'h1' })).toEqual({ label: undefined, by: 'h1' });
  });

  it('keeps both when the author gives both', () => {
    expect(name({ ariaLabel: 'Storage', ariaLabelledby: 'h1' })).toEqual({ label: 'Storage', by: 'h1' });
  });

  it('treats an empty author name as not given', () => {
    expect(name({ ariaLabel: '', ariaLabelledby: '' })).toEqual({ label: undefined, by: 'p-label' });
  });

  it('exports a warning that names the three ways to fix a missing name', () => {
    expect(PROGRESS_NAME_WARNING).toMatch(/^CocoKits: /);
    expect(PROGRESS_NAME_WARNING).toContain('Label');
    expect(PROGRESS_NAME_WARNING).toContain('aria-label');
    expect(PROGRESS_NAME_WARNING).toContain('aria-labelledby');
  });
});

describe('getProgressValueText', () => {
  const locales = ['en-US', 'de-DE', 'fa-IR'];
  const percentOne: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1 };
  const megabyte: Intl.NumberFormatOptions = { style: 'unit', unit: 'megabyte' };

  it.each(locales)('default is the whole percent in %s', (locale) => {
    expect(getProgressValueText({ value: 42, locale })).toBe(
      formatNumber(0.42, locale, { style: 'percent', maximumFractionDigits: 0 }),
    );
  });

  it('prints 42% in en-US', () => {
    expect(getProgressValueText({ value: 42, locale: 'en-US' })).toBe('42%');
  });

  it.each(locales)('format percent formats the fraction in %s', (locale) => {
    expect(getProgressValueText({ value: 33.333, locale, format: percentOne })).toBe(
      formatNumber(0.33333, locale, percentOne),
    );
  });

  it('format percent follows min and max', () => {
    expect(getProgressValueText({ value: 30, min: 20, max: 60, locale: 'en-US', format: percentOne })).toBe('25%');
  });

  it.each(locales)('format unit formats the value in %s', (locale) => {
    expect(getProgressValueText({ value: 4, max: 12, locale, format: megabyte })).toBe(
      formatNumber(4, locale, megabyte),
    );
  });

  it('format with a currency formats the value', () => {
    const format = { style: 'currency', currency: 'USD' } as const;
    expect(getProgressValueText({ value: 5, max: 10, locale: 'en-US', format })).toBe('$5.00');
  });

  it('getValueLabel gets the clamped value and the max and wins over format', () => {
    const calls: [number, number][] = [];
    const text = getProgressValueText({
      value: 150,
      max: 5,
      locale: 'en-US',
      format: percentOne,
      getValueLabel: (value, max) => {
        calls.push([value, max]);
        return `Step ${String(value)} of ${String(max)}`;
      },
    });
    expect(text).toBe('Step 5 of 5');
    expect(calls).toEqual([[5, 5]]);
  });

  it.each([undefined, null, Number.NaN, 'soon'])(
    'is undefined for the value %j and never calls getValueLabel',
    (value) => {
      const getValueLabel = (): string => {
        throw new Error('called');
      };
      expect(getProgressValueText({ value, locale: 'en-US', getValueLabel })).toBeUndefined();
    },
  );
});
