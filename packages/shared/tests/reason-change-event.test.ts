import { describe, expectTypeOf, it } from 'vitest';
import type {
  CheckChangeEvent,
  DateChangeEvent,
  FilesChangeEvent,
  NumberChangeEvent,
  OpenChangeEvent,
  RangeChangeEvent,
  ReasonChangeEvent,
  ReasonValueChangeEvent,
  SelectionChangeEvent,
  TextChangeEvent,
  TimeChangeEvent,
} from '../src/index';

/** The one shape of every change event: the value, why it changed and the event that caused it. */
interface Shape<T, Reason extends string> {
  readonly value: T;
  readonly reason: Reason;
  readonly event: Event | null;
}

describe('the bases of the change events', () => {
  it('ReasonChangeEvent carries a closed reason and the event or null', () => {
    expectTypeOf<ReasonChangeEvent<'user' | 'form-reset'>>().toEqualTypeOf<{
      readonly reason: 'user' | 'form-reset';
      readonly event: Event | null;
    }>();
  });

  it('ReasonValueChangeEvent adds the value', () => {
    expectTypeOf<ReasonValueChangeEvent<string, 'user'>>().toExtend<ReasonChangeEvent<'user'>>();
    expectTypeOf<ReasonValueChangeEvent<string, 'user'>>().toEqualTypeOf<Shape<string, 'user'>>();
  });

  it('takes any reason when none is named', () => {
    expectTypeOf<ReasonChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<ReasonValueChangeEvent<number>['reason']>().toEqualTypeOf<string>();
  });

  it('rejects a reason outside the union', () => {
    // @ts-expect-error 'api' is not a reason of this union
    const change: ReasonChangeEvent<'user'> = { reason: 'api', event: null };
    expectTypeOf(change).toBeObject();
  });
});

describe('the kinds of change', () => {
  it('give the value its type and keep the reasons of the component', () => {
    expectTypeOf<SelectionChangeEvent<'a' | 'b', 'user'>>().toEqualTypeOf<Shape<'a' | 'b', 'user'>>();
    expectTypeOf<CheckChangeEvent<'user'>>().toEqualTypeOf<Shape<boolean, 'user'>>();
    expectTypeOf<TextChangeEvent<'user'>>().toEqualTypeOf<Shape<string, 'user'>>();
    expectTypeOf<NumberChangeEvent<'user'>>().toEqualTypeOf<Shape<number | null, 'user'>>();
    expectTypeOf<DateChangeEvent<'user'>>().toEqualTypeOf<Shape<Date | null, 'user'>>();
    expectTypeOf<TimeChangeEvent<'user'>>().toEqualTypeOf<Shape<Date | null, 'user'>>();
    expectTypeOf<RangeChangeEvent<readonly number[], 'user'>>().toEqualTypeOf<Shape<readonly number[], 'user'>>();
    expectTypeOf<FilesChangeEvent<'user'>>().toEqualTypeOf<Shape<readonly File[], 'user'>>();
    expectTypeOf<OpenChangeEvent<'user'>>().toEqualTypeOf<Shape<boolean, 'user'>>();
  });

  it('take any reason when none is named', () => {
    expectTypeOf<SelectionChangeEvent<string>['reason']>().toEqualTypeOf<string>();
    expectTypeOf<CheckChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<TextChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<NumberChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<DateChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<TimeChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<RangeChangeEvent<number>['reason']>().toEqualTypeOf<string>();
    expectTypeOf<FilesChangeEvent['reason']>().toEqualTypeOf<string>();
    expectTypeOf<OpenChangeEvent['reason']>().toEqualTypeOf<string>();
  });
});
