// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { useFormParticipation } from '@cocokits/vue-core';
import {
  createSSRApp,
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  type App,
  type Component,
  type PropType,
  type VNode,
} from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CalendarRoot, RangeCalendarRoot } from '../../calendar';
import { day, selectedDays } from '../../calendar/tests/fixtures';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { DateFieldRoot } from '../../date-field';
import { DatePickerRoot, DateRangePickerRoot } from '../../date-picker';
import { stubTopLayer } from '../../date-picker/tests/fixtures';
import { Input } from '../../input';
import { useDefaultModel } from '../use-default-model';
import { must, nextTask } from './choice-helpers';
import { mountView } from './mount-helpers';

let app: App | undefined;
beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  app?.unmount();
  app = undefined;
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The props of a control; a key that is not given is not written by the parent. */
interface Binding {
  readonly modelValue?: unknown;
  readonly modelModifiers?: Record<string, true>;
  readonly defaultValue?: unknown;
  readonly 'onUpdate:modelValue'?: (value: unknown) => void;
}

/** A control under test, with the value `start` at first and `changed` after the change of the user. */
interface Subject {
  readonly name: string;
  readonly view: (binding: Binding) => VNode;
  readonly start: unknown;
  readonly changed: unknown;
  /** Values the parent passes one after the other; the last one differs from the one shown before it. */
  readonly writes: readonly unknown[];
  readonly shown: () => unknown;
  readonly change: () => Promise<void>;
}

const Probe = defineComponent({
  props: {
    modelValue: { type: null, default: undefined },
    modelModifiers: { type: Object, default: undefined },
    defaultValue: { type: null, default: undefined },
    /** Gives what a press on the button writes. */
    next: { type: Function as PropType<() => unknown>, default: () => 'Grace' },
  },
  emits: ['update:modelValue'],
  setup(props) {
    const model = useDefaultModel(props, 'modelValue', props.defaultValue);
    const mountValue: unknown = model.value;
    const elementRef = shallowRef<HTMLInputElement | null>(null);
    useFormParticipation({
      elementRef,
      getValue: () => String(model.value),
      onReset: () => {
        model.value = mountValue;
      },
    });
    const write = (): void => {
      model.value = props.next();
    };
    return () => [
      h('input', { type: 'hidden', ref: elementRef }),
      h('button', { type: 'button', onClick: write }, 'change'),
      h('output', String(model.value)),
    ];
  },
});

const textbox = (): HTMLInputElement => screen.getByRole('textbox');
const checkbox = (): HTMLInputElement => screen.getByRole('checkbox');

const probe: Subject = {
  name: 'useDefaultModel',
  view: (binding) => h(Probe, binding),
  start: 'Ada',
  changed: 'Grace',
  writes: ['Alan'],
  shown: () => screen.getByRole('status').textContent,
  change: () => userEvent.click(screen.getByRole('button')),
};
const input: Subject = {
  name: 'Input',
  view: (binding) => h(Input as Component, { 'aria-label': 'Name', ...binding }),
  start: 'Ada',
  changed: 'Grace',
  writes: ['Alan'],
  shown: () => textbox().value,
  change: async () => {
    // One change event, as a paste gives.
    textbox().focus();
    textbox().select();
    await userEvent.paste('Grace');
  },
};
const check: Subject = {
  name: 'Checkbox',
  view: ({ defaultValue, ...binding }) =>
    h(Checkbox as Component, { ...binding, defaultChecked: defaultValue }, () => 'Accept'),
  start: false,
  changed: true,
  // A checkbox has only two values, so the third one is the first one written again.
  writes: [true, false],
  shown: () => {
    expect(checkbox().closest('.cck-checkbox')?.hasAttribute('data-checked')).toBe(checkbox().checked);
    return checkbox().checked;
  },
  change: () => userEvent.click(checkbox()),
};

/** Renders a subject in a form, bound one-way, two-way or not at all. */
function setup(subject: Subject, mode: 'unbound' | 'one-way' | 'two-way', start: unknown = subject.start) {
  const reports: unknown[] = [];
  const value = shallowRef(start);
  const renders = ref(0);
  mountView(() =>
    h('form', { 'data-renders': renders.value }, [
      subject.view({
        ...(mode === 'unbound' ? { defaultValue: start } : { modelValue: value.value }),
        'onUpdate:modelValue': (next) => {
          reports.push(next);
          if (mode === 'two-way') value.value = next;
        },
      }),
    ]),
  );
  return {
    reports,
    held: () => value.value,
    /** The parent renders again with this value, also when it has it already. */
    write: async (next: unknown) => {
      value.value = next;
      renders.value += 1;
      await nextTick();
      await nextTick();
    },
    reset: async () => {
      must(document.querySelector('form')).reset();
      await nextTask();
      await nextTick();
    },
  };
}

describe.each([probe, input, check])('the value of $name', (subject) => {
  const { start, changed, shown, change } = subject;

  it('row 1: unbound, shows and reports a change of the user', async () => {
    const { reports } = setup(subject, 'unbound');
    expect(shown()).toBe(start);
    await change();
    expect(shown()).toBe(changed);
    expect(reports).toEqual([changed]);
  });

  it('rows 2 and 3: one-way, keeps the change, also when the parent renders again with its value', async () => {
    const { reports, write } = setup(subject, 'one-way');
    expect(shown()).toBe(start);
    await change();
    await nextTask();
    expect(shown()).toBe(changed);
    await write(start);
    expect(shown()).toBe(changed);
    expect(reports).toEqual([changed]);
  });

  it('row 4: one-way, a new value of the parent replaces the change and reports nothing', async () => {
    const { reports, write } = setup(subject, 'one-way');
    await change();
    for (const value of subject.writes) await write(value);
    expect(shown()).toBe(subject.writes.at(-1));
    expect(reports).toEqual([changed]);
  });

  it('row 5: one-way, the parent passes the changed value, and nothing happens', async () => {
    const { reports, write } = setup(subject, 'one-way');
    await change();
    await write(changed);
    expect(shown()).toBe(changed);
    expect(reports).toEqual([changed]);
  });

  it('rows 6 and 7: two-way, the parent holds the change and can write the old value back', async () => {
    const { reports, held, write } = setup(subject, 'two-way');
    await change();
    expect(shown()).toBe(changed);
    expect(held()).toBe(changed);
    await write(start);
    expect(shown()).toBe(start);
    expect(reports).toEqual([changed]);
  });

  it('row 8: two-way, a render with the same value changes nothing', async () => {
    const { reports, write } = setup(subject, 'two-way');
    await write(start);
    expect(shown()).toBe(start);
    expect(reports).toEqual([]);
  });

  it('row 9: one-way, a form reset restores the value at mount and reports it once', async () => {
    const { reports, reset } = setup(subject, 'one-way');
    await change();
    await reset();
    expect(shown()).toBe(start);
    expect(reports).toEqual([changed, start]);
    await reset();
    expect(reports).toEqual([changed, start]);
  });

  it('row 10: one-way, the server and the first client render show the value with no warning', async () => {
    const logs = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    const onUpdate = vi.fn();
    // The changed value, so a checkbox is checked.
    const render = (): VNode => subject.view({ modelValue: changed, 'onUpdate:modelValue': onUpdate });
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(createSSRApp({ render }));
    expect(shown()).toBe(changed);
    app = createSSRApp({ render });
    app.mount(container);
    await nextTick();
    expect(shown()).toBe(changed);
    for (const log of logs) expect(log).not.toHaveBeenCalled();
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

const names = { 'aria-label': 'When', locale: 'en-US' } as const;
const spinbuttons = (): HTMLElement[] => screen.getAllByRole('spinbutton');
const segments = (): string =>
  spinbuttons()
    .map((element) => element.textContent)
    .join('/');
/** Raises the first day segment by one. */
const raiseDay = async (): Promise<void> => {
  must(spinbuttons().find((element) => element.dataset.type === 'day')).focus();
  await userEvent.keyboard('{ArrowUp}');
};
const dateSubject = (name: string, component: unknown): Subject => ({
  name,
  view: (binding) => h(component as Component, { ...names, ...binding }),
  start: '12/5/2026',
  changed: '12/6/2026',
  writes: [],
  shown: segments,
  change: raiseDay,
});

const calendar: Subject = {
  ...dateSubject('Calendar', CalendarRoot),
  start: '2026-12-05',
  changed: '2026-12-06',
  shown: () => selectedDays().join(),
  change: () => userEvent.click(day('2026-12-06')),
};

describe.each([dateSubject('DateField', DateFieldRoot), dateSubject('DatePicker', DatePickerRoot), calendar])(
  'the date of $name, bound one-way',
  (subject) => {
    it.each([
      ['rows 2 and 3: a text', () => '2026-12-05'],
      ['rows 2, 3 and 11: a new Date of the same time', () => new Date(2026, 11, 5, 9, 30)],
    ] as [string, () => unknown][])('%s keeps the change when the parent renders again', async (_name, value) => {
      const { reports, write } = setup(subject, 'one-way', value());
      expect(subject.shown()).toBe(subject.start);
      await subject.change();
      expect(subject.shown()).toBe(subject.changed);
      await write(value());
      expect(subject.shown()).toBe(subject.changed);
      expect(reports).toHaveLength(1);
    });
  },
);

describe('a date range, bound one-way', () => {
  const range = (): object => ({ start: new Date(2026, 11, 5), end: new Date(2026, 11, 12) });

  const picker: Subject = {
    ...dateSubject('DateRangePicker', DateRangePickerRoot),
    view: (binding) => h(DateRangePickerRoot as Component, { ...names, ...binding, startName: 'from', endName: 'to' }),
  };

  it('row 12: a date range picker keeps the change when the parent passes a new range of the same two times', async () => {
    const { reports, write } = setup(picker, 'one-way', range());
    expect(segments()).toBe('12/5/2026/12/12/2026');
    await raiseDay();
    expect(segments()).toBe('12/6/2026/12/12/2026');
    await write(range());
    expect(segments()).toBe('12/6/2026/12/12/2026');
    expect([...new FormData(must(document.querySelector('form')))]).toEqual([
      ['from', '2026-12-06'],
      ['to', '2026-12-12'],
    ]);
    expect(reports).toHaveLength(1);
  });

  it('row 12: a range calendar does too', async () => {
    const { reports, write } = setup(dateSubject('RangeCalendar', RangeCalendarRoot), 'one-way', range());
    expect(selectedDays()).toHaveLength(8);
    await userEvent.click(day('2026-12-15'));
    await userEvent.click(day('2026-12-16'));
    expect(selectedDays()).toEqual(['2026-12-15', '2026-12-16']);
    await write(range());
    expect(selectedDays()).toEqual(['2026-12-15', '2026-12-16']);
    expect(reports).toHaveLength(1);
  });
});

describe('a date range that the parent changes in place', () => {
  const rows: readonly {
    readonly name: string;
    readonly component: unknown;
    readonly shown: () => unknown;
    readonly before: unknown;
    readonly after: unknown;
  }[] = [
    {
      name: 'DateRangePicker',
      component: DateRangePickerRoot,
      shown: segments,
      before: '1/5/2026/1/8/2026',
      after: '1/2/2026/1/8/2026',
    },
    { name: 'RangeCalendar', component: RangeCalendarRoot, shown: () => selectedDays().length, before: 4, after: 7 },
  ];

  /** A parent that holds one reactive range, and the values it was told. */
  function mountRange(component: unknown) {
    const range = ref({ start: new Date(2026, 0, 5), end: new Date(2026, 0, 8) });
    const reports: unknown[] = [];
    mountView(() =>
      h(component as Component, {
        ...names,
        modelValue: range.value,
        'onUpdate:modelValue': (next: unknown) => reports.push(next),
      }),
    );
    return { range, reports };
  }

  it.each(rows)('$name follows the new range after an equal copy', async ({ component, shown, before, after }) => {
    const { range, reports } = mountRange(component);
    range.value = { start: new Date(2026, 0, 5), end: new Date(2026, 0, 8) };
    await nextTick();
    expect(shown()).toBe(before);
    range.value.start = new Date(2026, 0, 2);
    await nextTick();
    expect(shown()).toBe(after);
    expect(reports).toEqual([]);
  });
});

describe('a list that the parent changes in place', () => {
  // The docs of the list models say: replace the array, do not change it in place.
  it('known limit: a CheckboxGroup follows it only until the first change of the user', async () => {
    const list = reactive<string[]>([]);
    mountView(() =>
      h(
        CheckboxGroup,
        {
          'aria-label': 'Toppings',
          modelValue: list,
          'onUpdate:modelValue': (next: string[]) => list.splice(0, list.length, ...next),
        },
        () => ['a', 'b', 'c'].map((value) => h(Checkbox, { value }, () => value)),
      ),
    );
    const checked = (): boolean[] => screen.getAllByRole<HTMLInputElement>('checkbox').map((box) => box.checked);
    list.push('b');
    await nextTick();
    expect(checked()).toEqual([false, true, false]);
    await userEvent.click(must(screen.getAllByRole('checkbox')[0]));
    expect([...list].sort()).toEqual(['a', 'b']);
    list.push('c');
    await nextTick();
    expect(checked()).toEqual([true, true, false]);
  });

  it('follows a new array after a change of the user', async () => {
    const list = shallowRef<readonly string[]>([]);
    mountView(() =>
      h(
        CheckboxGroup,
        {
          'aria-label': 'Toppings',
          modelValue: list.value,
          'onUpdate:modelValue': (next: readonly string[]) => {
            list.value = next;
          },
        },
        () => ['a', 'b'].map((value) => h(Checkbox, { value }, () => value)),
      ),
    );
    await userEvent.click(must(screen.getAllByRole('checkbox')[0]));
    list.value = [...list.value, 'b'];
    await nextTick();
    expect(screen.getAllByRole<HTMLInputElement>('checkbox').map((box) => box.checked)).toEqual([true, true]);
  });
});

describe('useDefaultModel', () => {
  it('keeps the shown value when the parent stops passing one', async () => {
    const bound = ref(true);
    mountView(() => h(Probe, bound.value ? { modelValue: 'Ada', defaultValue: 'Alan' } : { defaultValue: 'Alan' }));
    expect(probe.shown()).toBe('Ada');
    bound.value = false;
    await nextTick();
    expect(probe.shown()).toBe('Ada');
  });

  it.each([null, undefined])('takes a bound %s as a value, at the start and later', async (empty) => {
    const value = shallowRef<unknown>(empty);
    mountView(() => h(Probe, { modelValue: value.value, defaultValue: 'Alan' }));
    expect(probe.shown()).toBe(String(empty));
    value.value = 'Ada';
    await nextTick();
    expect(probe.shown()).toBe('Ada');
    value.value = empty;
    await nextTick();
    expect(probe.shown()).toBe(String(empty));
  });

  it('reports nothing for a write of the shown value, also of the default value', async () => {
    const update = vi.fn();
    mountView(() => h(Probe, { defaultValue: 'Grace', 'onUpdate:modelValue': update }));
    await probe.change();
    expect(update).not.toHaveBeenCalled();
  });

  it('can be emptied over a default value', async () => {
    const update = vi.fn();
    mountView(() => h(Probe, { defaultValue: 'Ada', next: () => undefined, 'onUpdate:modelValue': update }));
    await probe.change();
    expect(probe.shown()).toBe('undefined');
    expect(update).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('shows another value that the parent writes in the handler', async () => {
    const value = shallowRef<unknown>('Ada');
    mountView(() =>
      h(Probe, {
        modelValue: value.value,
        'onUpdate:modelValue': (next: unknown) => {
          value.value = `${String(next)}!`;
        },
      }),
    );
    await probe.change();
    expect(probe.shown()).toBe('Grace!');
  });
});

describe('an Input with v-model.trim', () => {
  const trimmed = (binding: Binding): VNode => input.view({ ...binding, modelModifiers: { trim: true } });

  it('two-way, emits the trimmed text and keeps the space that the user types between two words', async () => {
    const { held, reports } = setup({ ...input, view: trimmed }, 'two-way', '');
    await userEvent.type(textbox(), 'a b');
    expect(reports).toEqual(['a', 'a', 'a b']);
    expect(held()).toBe('a b');
    expect(textbox().value).toBe('a b');
  });
});
