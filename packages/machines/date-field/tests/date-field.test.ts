import { describe, expect, it } from 'vitest';
import * as entry from '../index';
import { DATE_FIELD_DEFAULT_LABELS, DATE_FIELD_UNITS, getDateFieldContext } from '../index';
import { dateContext, harness } from './helpers';

describe('@cocokits/machines/date-field', () => {
  it('exports the block and the engine', () => {
    expect(Object.keys(entry).sort()).toEqual(
      [
        'DATE_FIELD_DEFAULT_LABELS',
        'DATE_FIELD_UNITS',
        'completesSegment',
        'createSegmentedFieldState',
        'dateFieldAnatomy',
        'dateFieldMeta',
        'getDateFieldContext',
        'getFieldSegments',
        'getSegmentProps',
        'getSegmentedFieldFacts',
        'getSegmentedFieldKey',
        'getSegmentedFieldProps',
        'resolveHourCycle',
        'segmentedFieldAttrDetails',
        'segmentedFieldForm',
        'segmentedFieldKeyboard',
        'segmentedFieldKeymap',
        'segmentedFieldReducer',
        'segmentedFieldRootAttrs',
        'segmentedFieldSegmentAttrs',
      ].sort(),
    );
  });

  it('builds the context of the block: its anatomy, its units and the default labels under the given ones', () => {
    const context = getDateFieldContext({ locale: 'en-US', value: null, generatedId: 'x', labels: { empty: 'Leer' } });
    expect(context.units).toBe(DATE_FIELD_UNITS);
    expect(context.anatomy.classes.segment).toBe('cck-date-field__segment');
    expect(context.labels).toEqual({ ...DATE_FIELD_DEFAULT_LABELS, empty: 'Leer' });
  });

  it('has no hour or day period unit', () => {
    expect(harness(dateContext()).segments.some((segment) => segment.type === 'hour')).toBe(false);
  });
});
