// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, mergeProps, nextTick, ref, type PropType, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SegmentedFieldEdge } from '@cocokits/machines/date-field';
import { DateFieldRoot } from '../../date-field';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { TimeFieldRoot } from '../../time-field';
import { TimePickerRoot } from '../../time-picker';
import { SegmentElement, useSegmentedField } from '../segmented-field';
import type { SegmentedFieldArgs, SegmentedFieldHandle } from '../segmented-field.types';
import { mountView, pick } from './mount-helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A block that is none of the shipped ones: its own anatomy, two units, a reason of its own. */
const probe = { classes: { root: 'cck-probe', segment: 'cck-probe__segment' } };

interface ProbeOptions {
  readonly id?: string;
  readonly defaultValue?: string;
  readonly disabled?: boolean;
  readonly required?: boolean;
  readonly onChange?: SegmentedFieldArgs<'option'>['onChange'];
  readonly onEdge?: SegmentedFieldArgs<'option'>['onEdge'];
  readonly onKeyDown?: SegmentedFieldArgs<'option'>['onKeyDown'];
  readonly onFocus?: SegmentedFieldArgs<'option'>['onFocus'];
  readonly onBlur?: SegmentedFieldArgs<'option'>['onBlur'];
  /** What the app puts on every segment, such as a handler that runs before the engine's. */
  readonly onSegmentKeydown?: (event: KeyboardEvent) => void;
  readonly onHandle?: (handle: SegmentedFieldHandle<'option'>) => void;
}

/** The probe block, built only on the internal exports. */
const Probe = defineComponent({
  name: 'Probe',
  props: { options: { type: Object as PropType<ProbeOptions>, default: () => ({}) } },
  setup(props) {
    const { options } = props;
    const model = ref<Date | string | null | undefined>(options.defaultValue);
    const handle = useSegmentedField<'option'>({
      componentName: 'Probe',
      model,
      form: () => undefined,
      context: () => ({
        anatomy: probe,
        units: ['day', 'month'],
        locale: 'en-US',
        ariaLabel: 'Probe',
        id: options.id,
        disabled: options.disabled,
        required: options.required,
      }),
      onChange: options.onChange,
      onEdge: options.onEdge,
      onKeyDown: options.onKeyDown,
      onFocus: options.onFocus,
      onBlur: options.onBlur,
    });
    options.onHandle?.(handle);
    return () => [
      h('div', mergeProps(handle.rootBound({}, {}), { ref: handle.setRoot }), [
        ...handle.segments.value.map((segment) =>
          h(SegmentElement, {
            key: segment.id,
            handle,
            segment,
            onKeydown: options.onSegmentKeydown,
          }),
        ),
        ...handle.hiddenInputs(),
      ]),
      h('button', { type: 'button' }, 'trigger'),
      h('button', { type: 'button' }, 'outside'),
    ];
  },
});

const mountProbe = (options: ProbeOptions = {}): void => {
  mountView(() => h(Probe, { options }));
};

const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-probe');
  if (!element) throw new Error('Expected the probe.');
  return element;
};
const unit = (type: string): HTMLElement => {
  const element = document.querySelector<HTMLElement>(`.cck-probe__segment[data-type="${type}"]`);
  if (!element) throw new Error(`Expected the ${type} segment.`);
  return element;
};

describe('a block built on the segmented field internals', () => {
  it('renders the segments of its own anatomy as direct children of the root, the hidden input apart', () => {
    mountProbe();
    const children = [...root().children];
    expect(children.slice(0, -1).every((child) => child.classList.contains('cck-probe__segment'))).toBe(true);
    expect(children.at(-1)?.tagName).toBe('INPUT');
    expect(root().getAttribute('role')).toBe('group');
    expect(root().querySelectorAll('*:not(.cck-probe__segment):not(input)')).toHaveLength(0);
  });

  it('gives each segment the id of the engine, with a counter for the literals', () => {
    mountProbe({ id: 'p' });
    expect([...root().children].slice(0, -1).map((child) => child.id)).toEqual(['p-month', 'p-literal-1', 'p-day']);
  });

  it('accepts typed digits, moves focus with the arrows and reports blur once', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    mountProbe({ onBlur, onFocus });
    await user.click(unit('month'));
    await user.keyboard('3');
    expect(unit('month').textContent).toBe('3');
    expect(document.activeElement).toBe(unit('day'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(unit('month'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.click(screen.getByText('outside'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('takes its host attributes from its own anatomy', () => {
    mountProbe({ disabled: true, required: true });
    expect(root().classList.contains('cck-probe')).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(root().hasAttribute('data-required')).toBe(true);
  });
});

describe('the edge effect', () => {
  it('reports after-last for Right Arrow on the last segment and before-first for Left on the first', async () => {
    const user = userEvent.setup();
    const edges: SegmentedFieldEdge[] = [];
    mountProbe({ onEdge: (edge) => edges.push(edge) });
    await user.click(unit('day'));
    await user.keyboard('{ArrowRight}');
    expect(edges).toEqual(['after-last']);
    expect(document.activeElement).toBe(unit('day'));
    await user.click(unit('month'));
    await user.keyboard('{ArrowLeft}');
    expect(edges).toEqual(['after-last', 'before-first']);
    await user.keyboard('{ArrowUp}{ArrowDown}{Home}');
    expect(edges).toHaveLength(2);
  });

  it('works unchanged without the hook', async () => {
    const user = userEvent.setup();
    mountProbe();
    await user.click(unit('day'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(unit('day'));
  });
});

describe('the key hook', () => {
  it('takes a key before the engine and leaves the default alone', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const seen: boolean[] = [];
    mountProbe({
      defaultValue: '2026-12-05',
      onChange,
      onKeyDown: (event) => {
        if (event.altKey && event.key === 'ArrowDown') {
          seen.push(event.defaultPrevented);
          return true;
        }
        return false;
      },
    });
    await user.click(unit('day'));
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(seen).toEqual([false]);
    expect(unit('day').textContent).toBe('5');
    expect(onChange).not.toHaveBeenCalled();
    await user.keyboard('{ArrowDown}');
    expect(unit('day').textContent).toBe('4');
  });

  it('ignores a modified key without the hook', async () => {
    const user = userEvent.setup();
    mountProbe({ defaultValue: '2026-12-05' });
    await user.click(unit('day'));
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    expect(unit('day').textContent).toBe('5');
  });

  it('does not call the hook for a key an app handler prevented', async () => {
    const user = userEvent.setup();
    const hook = vi.fn(() => false);
    mountProbe({
      defaultValue: '2026-12-05',
      onKeyDown: hook,
      onSegmentKeydown: (event) => {
        event.preventDefault();
      },
    });
    await user.click(unit('day'));
    await user.keyboard('{ArrowUp}');
    expect(hook).not.toHaveBeenCalled();
    expect(unit('day').textContent).toBe('5');
  });
});

describe("the block's own value reason", () => {
  const given = new Date(2026, 5, 15, 9, 30);

  it.each([
    ['an empty field', undefined],
    ['a complete field', '2026-12-05'],
  ])('sets the value on %s and emits once with the reason', async (_name, start) => {
    let handle: SegmentedFieldHandle<'option'> | undefined;
    const onChange = vi.fn();
    mountProbe({ defaultValue: start, onChange, onHandle: (next) => (handle = next) });
    handle?.setValue(given, 'option');
    await nextTick();
    expect(unit('month').textContent).toBe('6');
    expect(unit('day').textContent).toBe('15');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]).toEqual(given);
    expect(onChange.mock.calls[0]?.[1]).toBe('option');
    expect(root().hasAttribute('data-dirty')).toBe(true);
  });

  it('sets the value on a half-filled field and empties every segment for null', async () => {
    const user = userEvent.setup();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    const onChange = vi.fn();
    mountProbe({ onChange, onHandle: (next) => (handle = next) });
    await user.click(unit('month'));
    await user.keyboard('3');
    handle?.setValue(given, 'option');
    await nextTick();
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(unit('month').textContent).toBe('6');
    handle?.setValue(null, 'option');
    await nextTick();
    expect(unit('month').textContent).toBe('mm');
    expect(unit('day').textContent).toBe('dd');
    expect(onChange.mock.calls[1]?.[0]).toBeNull();
  });

  it('keeps the reason of a shipped block closed to its own two reasons', () => {
    const args: SegmentedFieldArgs = {
      componentName: 'Probe',
      model: ref(null),
      form: () => undefined,
      context: () => ({ anatomy: probe, units: ['day'], locale: 'en-US' }),
      // @ts-expect-error A reason the block did not add is not in the union.
      onChange: (_value: Date | null, reason: 'option') => reason,
    };
    expect(args.componentName).toBe('Probe');
  });
});

describe('the focus boundary', () => {
  it('counts a registered button as inside the field', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    const onFocus = vi.fn();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    mountProbe({ onBlur, onFocus, onHandle: (next) => (handle = next) });
    const stop = handle?.registerInside(screen.getByText('trigger'));
    await user.click(unit('month'));
    expect(onFocus).toHaveBeenCalledTimes(1);
    await user.click(screen.getByText('trigger'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.click(unit('day'));
    expect(onBlur).not.toHaveBeenCalled();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.click(screen.getByText('trigger'));
    await user.click(screen.getByText('outside'));
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-focused')).toBe(false);
    stop?.();
  });

  it('reports a blur from a segment to the button after it is unregistered', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    let handle: SegmentedFieldHandle<'option'> | undefined;
    mountProbe({ onBlur, onHandle: (next) => (handle = next) });
    const stop = handle?.registerInside(screen.getByText('trigger'));
    stop?.();
    await user.click(unit('month'));
    await user.click(screen.getByText('trigger'));
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});

describe('the visits of the focus', () => {
  it('reports no second focus after a focusout that keeps the focus, and one blur on leaving', async () => {
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    mountProbe(events);
    unit('month').focus();
    unit('month').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await nextTick();
    unit('month').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await nextTick();
    expect(events.onFocus).toHaveBeenCalledTimes(1);
    expect(events.onBlur).not.toHaveBeenCalled();
    expect(root().hasAttribute('data-touched')).toBe(false);
    unit('month').blur();
    // One tick settles where the focus went, the next one renders the fact.
    await nextTick();
    await nextTick();
    expect(events.onBlur).toHaveBeenCalledTimes(1);
    expect(root().hasAttribute('data-touched')).toBe(true);
    unit('day').focus();
    expect(events.onFocus).toHaveBeenCalledTimes(2);
  });
});

describe('a press outside the field', () => {
  const first = (): HTMLElement => screen.getAllByRole('spinbutton')[0];
  const found = (selector: string): Element => {
    const element = document.querySelector(selector);
    if (element === null) throw new Error(`No ${selector}.`);
    return element;
  };

  it.each([
    { name: 'on empty page area', target: () => document.body },
    { name: 'on page text', target: () => found('#text') },
    { name: 'on a button', target: () => found('#other') },
    { name: 'on a segment', target: () => first(), caret: true },
    { name: 'that the page prevented', target: () => found('#kept'), caret: true, prevented: true },
    { name: 'whose caret would land in a segment', target: () => document.body, caret: true, refused: true },
  ])(
    '$name keeps its default, and only the caret can be refused',
    ({ target, caret = false, prevented = false, refused = false }) => {
      mountView(() => [
        h(Probe),
        h('p', { id: 'text' }, 'Text'),
        h('button', { id: 'other', type: 'button' }, 'Other'),
        h('div', {
          id: 'kept',
          onMousedown: (event: Event) => {
            event.preventDefault();
          },
        }),
      ]);
      // jsdom places no caret: this stands for the browser that would put it into the first segment.
      if (caret) Object.assign(document, { caretRangeFromPoint: () => ({ startContainer: first() }) });
      const [press, start] = ['mousedown', 'selectstart'].map((type) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true });
        target().dispatchEvent(event);
        return event;
      });
      Reflect.deleteProperty(document, 'caretRangeFromPoint');
      expect(press.defaultPrevented).toBe(prevented);
      expect(start.defaultPrevented).toBe(refused);
    },
  );
});

interface Block {
  readonly name: string;
  readonly ui: (locale: string, props?: Record<string, unknown>) => VNode;
  readonly target: string;
}
const inBox: readonly Block[] = [
  { name: 'the Date field', ui: (locale, props) => h(DateFieldRoot, { locale, ...props }), target: '.cck-date-field' },
  { name: 'the Time field', ui: (locale, props) => h(TimeFieldRoot, { locale, ...props }), target: '.cck-time-field' },
  {
    name: 'the Time picker',
    ui: (locale, props) => h(TimePickerRoot, { locale, ...props }),
    target: '.cck-time-picker__field',
  },
];

describe.each(inBox)('a press inside $name without a FormField', ({ ui, target }) => {
  it.each(
    [target, `${target} [data-type="literal"]`].flatMap((selector) =>
      [undefined, 1].flatMap((from) => [false, true].map((stopped) => ({ selector, from, stopped }))),
    ),
  )('focuses the first segment: $selector, from segment $from, stopped by a parent $stopped', async (row) => {
    const user = userEvent.setup();
    const events = { onFocus: vi.fn(), onBlur: vi.fn(), 'aria-label': 'Start' };
    const stop = (event: Event): void => {
      event.stopPropagation();
    };
    mountView(() => h('div', row.stopped ? { onMousedown: stop } : {}, [ui('en-US', events)]));
    const segments = screen.getAllByRole('spinbutton');
    if (row.from !== undefined) segments[row.from].focus();
    await user.click(pick(document.body, row.selector));
    expect(document.activeElement).toBe(segments[0]);
    expect(document.querySelector('[data-touched]')).toBeNull();
    expect(events.onFocus).toHaveBeenCalledTimes(1);
    expect(events.onBlur).not.toHaveBeenCalled();
  });
});

describe.each(inBox)('a press inside the box of $name in a FormField', ({ ui, target }) => {
  const locale = ref('en-US');
  const mountBox = (): void => {
    locale.value = 'en-US';
    mountView(() =>
      h(FormField, null, {
        label: () => h(Label, null, () => 'Name'),
        default: () => ui(locale.value),
        suffix: () => h('button', { type: 'button' }, 'Help'),
      }),
    );
  };
  const first = (): HTMLElement => screen.getAllByRole('spinbutton')[0];
  const press = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
    const element = document.querySelector<HTMLElement>(target);
    if (element === null) throw new Error(`No ${target}.`);
    await user.click(element);
    expect(document.activeElement).toBe(first());
    await user.click(element);
    expect(document.activeElement).toBe(first());
  };

  it('focuses the first segment, also a second time and after the segments are drawn again', async () => {
    const user = userEvent.setup();
    mountBox();
    await press(user);
    (document.activeElement as HTMLElement).blur();
    locale.value = 'ja-JP';
    await nextTick();
    await press(user);
  });

  it('leaves a press on a suffix button to the button', async () => {
    const user = userEvent.setup();
    mountBox();
    const button = screen.getByRole('button', { name: 'Help' });
    await user.click(button);
    expect(document.activeElement).toBe(button);
  });
});

describe('a submit after reset()', () => {
  it('counts again', async () => {
    let handle: SegmentedFieldHandle<'option'> | undefined;
    mountView(() =>
      h(
        'form',
        {
          onSubmit: (event: Event) => {
            event.preventDefault();
          },
        },
        [h(Probe, { options: { onHandle: (next: SegmentedFieldHandle<'option'>) => (handle = next) } })],
      ),
    );
    const submit = async (): Promise<void> => {
      document.querySelector('form')?.requestSubmit();
      await nextTick();
    };
    await submit();
    expect(root().hasAttribute('data-submitted')).toBe(true);
    handle?.reset();
    await nextTick();
    expect(root().hasAttribute('data-submitted')).toBe(false);
    await submit();
    expect(root().hasAttribute('data-submitted')).toBe(true);
  });
});

describe('reset() in the submit handler', () => {
  it('leaves no data-submitted', async () => {
    let handle: SegmentedFieldHandle<'option'> | undefined;
    const onSubmit = (event: Event): void => {
      event.preventDefault();
      handle?.reset();
    };
    mountView(() =>
      h('form', { onSubmit }, [
        h(Probe, { options: { onHandle: (next: SegmentedFieldHandle<'option'>) => (handle = next) } }),
      ]),
    );
    for (const submit of ['first', 'second']) {
      document.querySelector('form')?.requestSubmit();
      await nextTick();
      expect(root().hasAttribute('data-submitted'), submit).toBe(false);
    }
  });
});
