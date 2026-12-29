import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cases, removeOf, textbox, visitList } from './visit-fixtures';

afterEach(() => {
  vi.restoreAllMocks();
});

const [A, B, C] = [{ value: 'A' }, { value: 'B' }, { value: 'C' }];

describe.each(cases)('Chip list whose user removes an enabled chip, $name', (row) => {
  it.each([
    { key: 'Backspace', on: 'B', left: ['A', 'C'], next: 'A' },
    { key: 'Delete', on: 'B', left: ['A', 'C'], next: 'C' },
    { key: 'Backspace', on: 'A', left: ['B', 'C'], next: null },
    { key: 'Delete', on: 'C', left: ['A', 'B'], next: null },
  ])('goes on with the visit after $key on $on', async ({ key, on, left, next }) => {
    const { host, expectVisit } = await visitList(row, [A, B, C], `Remove ${on}`);
    await userEvent.setup().keyboard(`{${key}}`);
    expect(host.dishes().map(({ value }) => value)).toEqual(left);
    await expectVisit(next === null ? textbox() : removeOf(next));
  });

  it('goes on with the visit after Delete on the content button of the last chip', async () => {
    const { host, expectVisit } = await visitList(row, [A, { ...B, selected: false }], 'B');
    await userEvent.setup().keyboard('{Delete}');
    expect(host.dishes()).toEqual([A]);
    await expectVisit(textbox());
  });

  it.each([[[A, B]], [[B]]])('goes on with the visit after a press on the remove button of %j', async (entries) => {
    const { host, expectVisit } = await visitList(row, entries, 'Remove B');
    await userEvent.setup().click(removeOf('B'));
    expect(host.dishes()).toEqual(entries.slice(0, -1));
    await expectVisit(textbox());
  });

  it.each(['{Delete}', '{Enter}'])(
    'is left once when %s removes the last chip and nothing takes the focus',
    async (key) => {
      const { host, settle, expectLeft } = await visitList(row, [B], 'Remove B');
      vi.spyOn(textbox(), 'focus').mockImplementation(() => undefined);
      await userEvent.setup().keyboard(key);
      await settle();
      expect(host.dishes()).toEqual([]);
      expectLeft();
    },
  );
});
