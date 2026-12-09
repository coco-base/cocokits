import { describe, expect, it } from 'vitest';
import { getSegmentedFieldKey, segmentedFieldKeymap } from '../segmented-field-keys';
import { dateFieldAnatomy, dateFieldMeta } from '../index';
import { timeFieldAnatomy, timeFieldMeta } from '../../time-field';
import type { SegmentedFieldKey } from '../segmented-field.types';

const DISPLAY: Record<SegmentedFieldKey, string> = {
  ArrowUp: 'Up Arrow',
  ArrowDown: 'Down Arrow',
  ArrowLeft: 'Left Arrow',
  ArrowRight: 'Right Arrow',
  PageUp: 'Page Up',
  PageDown: 'Page Down',
  Home: 'Home',
  End: 'End',
  Backspace: 'Backspace',
  Delete: 'Delete',
};
/** Keys the browser or the adapter handles, not the keymap. */
const OUTSIDE_THE_KEYMAP = ['Tab', 'Shift+Tab', 'Digit', 'First letter of the AM or PM text', 'Enter'];

const metaKeys = dateFieldMeta.keyboard.flatMap((row) => row.key.split(/ \/ |, /));

describe('the keymap and the meta table agree', () => {
  it('lists every key of the keymap in the meta', () => {
    for (const key of Object.keys(segmentedFieldKeymap) as SegmentedFieldKey[]) {
      expect(metaKeys, key).toContain(DISPLAY[key]);
    }
  });

  it('lists nothing in the meta that is neither in the keymap nor handled outside it', () => {
    const known = new Set([...Object.values(DISPLAY), ...OUTSIDE_THE_KEYMAP]);
    for (const key of metaKeys) expect(known.has(key), key).toBe(true);
  });

  it('maps a keydown to a key and ignores modified keys and composition', () => {
    const base = { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };
    expect(getSegmentedFieldKey({ ...base, key: 'ArrowUp' })).toBe('ArrowUp');
    expect(getSegmentedFieldKey({ ...base, key: 'a' })).toBeNull();
    expect(getSegmentedFieldKey({ ...base, key: 'Tab' })).toBeNull();
    expect(getSegmentedFieldKey({ ...base, key: 'ArrowDown', altKey: true })).toBeNull();
    expect(getSegmentedFieldKey({ ...base, key: 'Backspace', isComposing: true })).toBeNull();
    expect(getSegmentedFieldKey({ ...base, key: 'Backspace', keyCode: 229 })).toBeNull();
  });
});

describe('anatomy and meta', () => {
  it('names the classes of the Anatomy table', () => {
    expect(dateFieldAnatomy.classes).toEqual({ root: 'cck-date-field', segment: 'cck-date-field__segment' });
    expect(timeFieldAnatomy.classes).toEqual({ root: 'cck-time-field', segment: 'cck-time-field__segment' });
  });

  it.each([dateFieldMeta, timeFieldMeta])('records the data attributes, the roles and the pattern', (meta) => {
    expect(meta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/');
    expect(meta.roles).toEqual({ root: 'group', segment: 'spinbutton' });
    expect(meta.dataAttrs.root).toHaveLength(10);
    expect(meta.dataAttrs.segment).toEqual(['data-type', 'data-placeholder']);
    for (const name of [...meta.dataAttrs.root, ...meta.dataAttrs.segment]) {
      expect(meta.dataAttrDetails?.[name], name).toBeDefined();
    }
  });
});
