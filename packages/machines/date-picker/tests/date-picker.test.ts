import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/machines/date-picker', () => {
  it('exports the anatomy, the meta, the labels, the props per part and the pieces that join the fields', () => {
    expect(Object.keys(entry).sort()).toEqual(
      [
        'DATE_PICKER_LABELS',
        'createRangeDraft',
        'datePickerAnatomy',
        'datePickerMeta',
        'getContentProps',
        'getDatePickerFacts',
        'getEdgeFocus',
        'getPeriodStart',
        'getFieldContext',
        'getFieldProps',
        'getInvalidReasons',
        'getRootProps',
        'getSeparatorProps',
        'getTriggerIconProps',
        'getTriggerProps',
        'joinRangeDraft',
      ].sort(),
    );
  });
});
