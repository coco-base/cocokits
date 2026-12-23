import { describe, expect, it, vi } from 'vitest';
import { calendarMeta, getCalendarProps, type CalendarState } from '../index';
import { state } from './helpers';

const root = (over: Partial<CalendarState> = {}) => getCalendarProps(state(over), vi.fn()).root;

describe('data-range on the root', () => {
  it('is present, with empty text, while the selection is a range', () => {
    expect(root({ selection: 'range' })['data-range']).toBe('');
    expect(root({ selection: 'range', view: 'year', disabled: true })['data-range']).toBe('');
  });

  it('is absent for a single date', () => {
    expect(root()['data-range']).toBeUndefined();
  });

  it('is a root fact of the meta', () => {
    expect(calendarMeta.dataAttrs.root).toContain('data-range');
    expect(calendarMeta.dataAttrDetails?.['data-range']?.setWhen).toBeTruthy();
  });
});
