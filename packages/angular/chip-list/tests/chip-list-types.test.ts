import type { ModelSignal, OutputEmitterRef } from '@angular/core';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { ChipListChangeDetails, ChipListItem, ChipListValue, CckChipList } from '../index';

interface Tag extends ChipListItem {
  readonly id: number;
}

describe('Chip list value types', () => {
  it('takes a state of readonly string[] back with no cast', () => {
    expectTypeOf<CckChipList['value']>().toEqualTypeOf<ModelSignal<readonly string[]>>();
    expectTypeOf<CckChipList['value']>().toEqualTypeOf<ModelSignal<ChipListValue>>();
    expectTypeOf<CckChipList['valueChangeDetails']>().toEqualTypeOf<OutputEmitterRef<ChipListChangeDetails>>();
    expectTypeOf<ChipListChangeDetails['value']>().toEqualTypeOf<readonly string[]>();
    expect(true).toBe(true);
  });

  it('keeps the item type, and the texts the user can add', () => {
    expectTypeOf<CckChipList<ChipListItem>['value']>().toEqualTypeOf<ModelSignal<readonly (ChipListItem | string)[]>>();
    expectTypeOf<CckChipList<Tag>['value']>().toEqualTypeOf<ModelSignal<readonly (Tag | string)[]>>();
    expectTypeOf<CckChipList<Tag>['valueChangeDetails']>().toEqualTypeOf<
      OutputEmitterRef<ChipListChangeDetails<Tag>>
    >();
    expect(true).toBe(true);
  });

  it('refuses a state that cannot hold the typed text', () => {
    // @ts-expect-error a list of items only cannot take back the texts the user types
    expectTypeOf<CckChipList<ChipListItem>['value']>().toEqualTypeOf<ModelSignal<readonly ChipListItem[]>>();
    expect(true).toBe(true);
  });
});
