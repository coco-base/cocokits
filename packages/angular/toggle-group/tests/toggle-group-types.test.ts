import type { ModelSignal, OutputEmitterRef } from '@angular/core';
import { describe, expect, expectTypeOf, it } from 'vitest';
import type { CckToggleGroup, ToggleGroupChangeDetails } from '../index';

describe('Toggle group value types', () => {
  it('keeps the union when nothing sets the value type', () => {
    expectTypeOf<CckToggleGroup['value']>().toEqualTypeOf<ModelSignal<string | readonly string[] | null>>();
    expectTypeOf<ToggleGroupChangeDetails['value']>().toEqualTypeOf<string | readonly string[] | null>();
    expect(true).toBe(true);
  });

  it('types the whole value from the binding', () => {
    expectTypeOf<CckToggleGroup<readonly string[]>['value']>().toEqualTypeOf<ModelSignal<readonly string[] | null>>();
    expectTypeOf<CckToggleGroup<readonly string[]>['valueChangeDetails']>().toEqualTypeOf<
      OutputEmitterRef<ToggleGroupChangeDetails<readonly string[]>>
    >();
    expect(true).toBe(true);
  });

  it('lets a typed list event go to a handler of the bare type', () => {
    expectTypeOf<ToggleGroupChangeDetails<readonly string[]>>().toExtend<ToggleGroupChangeDetails>();
    expect(true).toBe(true);
  });

  it('refuses a list of numbers', () => {
    // @ts-expect-error Toggle values are strings
    expectTypeOf<CckToggleGroup<readonly number[]>>().toBeObject();
    expect(true).toBe(true);
  });
});
