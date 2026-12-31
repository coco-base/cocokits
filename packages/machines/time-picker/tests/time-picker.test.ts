import { describe, expect, it } from 'vitest';
import * as entry from '../index';
import { timePickerAnatomy, timePickerMeta } from '../index';

describe('@cocokits/machines/time-picker', () => {
  it('exports the machine and nothing of the segment engine', () => {
    expect(Object.keys(entry).sort()).toEqual([
      'DEFAULT_TIME_PICKER_LABELS',
      'createTimePickerState',
      'generateTimeOptions',
      'getTimePickerProps',
      'parseTimeInterval',
      'timePickerAnatomy',
      'timePickerMeta',
      'transitionTimePicker',
    ]);
  });

  it('names the classes of the Anatomy table', () => {
    expect(timePickerAnatomy.classes).toEqual({
      root: 'cck-time-picker',
      field: 'cck-time-picker__field',
      segment: 'cck-time-picker__segment',
      trigger: 'cck-time-picker__trigger',
      triggerIcon: 'cck-time-picker__trigger-icon',
      content: 'cck-time-picker__content',
      option: 'cck-time-picker__option',
      optionContent: 'cck-time-picker__option-content',
      optionIndicator: 'cck-time-picker__option-indicator',
    });
  });

  it('records a data attribute detail for every attribute of every part', () => {
    for (const names of Object.values(timePickerMeta.dataAttrs)) {
      for (const name of names) expect(timePickerMeta.dataAttrDetails?.[name], name).toBeDefined();
    }
    expect(timePickerMeta.dataAttrs.root).toContain('data-state');
    expect(timePickerMeta.dataAttrs.segment).toEqual(['data-type', 'data-placeholder']);
    expect(timePickerMeta.dataAttrs.content).toEqual(['data-state', 'data-side', 'data-align']);
    expect(timePickerMeta.dataAttrs.option).toEqual(['data-selected', 'data-highlighted', 'data-disabled']);
  });

  it('lists the four sides and the three alignments of the list', () => {
    expect(timePickerMeta.dataAttrDetails?.['data-side']?.values).toEqual(['top', 'bottom', 'left', 'right']);
    expect(timePickerMeta.dataAttrDetails?.['data-align']?.values).toEqual(['start', 'center', 'end', 'stretch']);
  });

  it('records the roles, the pattern and the default elements', () => {
    expect(timePickerMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/');
    expect(timePickerMeta.roles).toMatchObject({
      root: 'group',
      field: null,
      segment: 'spinbutton',
      trigger: 'combobox',
      content: 'listbox',
      option: 'option',
    });
    expect(timePickerMeta.defaultElements).toMatchObject({ root: 'div', field: 'span', trigger: 'button' });
  });
});
