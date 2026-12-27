// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { nextTask } from '../../internal/tests/choice-helpers';
import { mountView } from '../../internal/tests/mount-helpers';
import { SliderRoot, SliderThumb, SliderTrack, SliderValue } from '../index';
import { inputs, one, pair, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const form = (): HTMLFormElement => {
  const element = document.querySelector('form');
  if (element === null) throw new Error('No form.');
  return element;
};
const entries = (name: string): string[] => new FormData(form()).getAll(name).map(String);

describe('Slider in a native form', () => {
  it('sends the value under the name: one entry for one thumb, two for a range', () => {
    mountView(() => h('form', null, [one({ name: 'volume', defaultValue: 40 }), pair({ name: 'price' })]));
    expect(entries('volume')).toEqual(['40']);
    expect(entries('price')).toEqual(['20', '80']);
  });

  it('lets a thumb name win over the root name', () => {
    mountView(() =>
      h('form', null, [
        h(SliderRoot, { name: 'price', defaultValue: [10, 90], ariaLabel: 'Price' }, () =>
          h(SliderTrack, null, () => [h(SliderThumb, { index: 0 }), h(SliderThumb, { index: 1, name: 'max-price' })]),
        ),
      ]),
    );
    expect(entries('price')).toEqual(['10']);
    expect(entries('max-price')).toEqual(['90']);
  });

  it('works for a slider outside its form with the `form` attribute', () => {
    mountView(() => [h('form', { id: 'f' }), one({ name: 'volume', form: 'f', defaultValue: 30 })]);
    expect(entries('volume')).toEqual(['30']);
    expect(inputs()[0].form).toBe(form());
  });

  it('disables the inputs with a disabled fieldset', async () => {
    mountView(() => h('form', null, h('fieldset', { disabled: true }, one({ name: 'volume' }))));
    await nextTask();
    await nextTick();
    expect(inputs()[0].disabled).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(entries('volume')).toEqual([]);
  });

  it('restores the value at mount on a reset, emits the value and clears touched, dirty and submitted', async () => {
    const change = vi.fn();
    mountView(() =>
      h(
        'form',
        {
          onSubmit: (event: Event) => {
            event.preventDefault();
          },
        },
        [pair({ name: 'price', 'onUpdate:modelValue': change })],
      ),
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await user.tab();
    await user.tab();
    form().requestSubmit();
    await nextTick();
    expect(entries('price')).toEqual(['22', '80']);
    for (const name of ['touched', 'dirty', 'submitted']) expect(root().hasAttribute(`data-${name}`), name).toBe(true);
    change.mockClear();
    form().reset();
    await nextTask();
    await nextTick();
    expect(entries('price')).toEqual(['20', '80']);
    expect(change.mock.calls).toEqual([[[20, 80]]]);
    for (const name of ['touched', 'dirty', 'submitted']) expect(root().hasAttribute(`data-${name}`), name).toBe(false);
  });

  it('restores and emits the value shown at mount, not an off-grid prop, on a reset', async () => {
    const change = vi.fn();
    mountView(() =>
      h('form', null, [one({ name: 'volume', defaultValue: 33, step: 10, 'onUpdate:modelValue': change })]),
    );
    expect(entries('volume')).toEqual(['30']);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(entries('volume')).toEqual(['40']);
    change.mockClear();
    form().reset();
    await nextTask();
    await nextTick();
    expect(change.mock.calls).toEqual([[30]]);
    expect(inputs()[0].value).toBe('30');
  });

  it('emits nothing on a reset of a bound range that never moved', async () => {
    const change = vi.fn();
    const value = ref<readonly [number, number]>([20, 80]);
    mountView(() =>
      h('form', null, [
        pair({
          modelValue: value.value,
          'onUpdate:modelValue': (next: readonly [number, number]) => {
            change(next);
            value.value = next;
          },
        }),
      ]),
    );
    form().reset();
    await nextTask();
    await nextTick();
    expect(change).not.toHaveBeenCalled();
  });

  it('emits nothing on a reset of an unmoved range that a changed min clamps', async () => {
    const change = vi.fn();
    const value = ref<readonly [number, number]>([20, 80]);
    const min = ref(0);
    mountView(() =>
      h('form', null, [
        pair({
          name: 'price',
          min: min.value,
          modelValue: value.value,
          'onUpdate:modelValue': (next: readonly [number, number]) => {
            change(next);
            value.value = next;
          },
        }),
      ]),
    );
    min.value = 30;
    await nextTick();
    form().reset();
    await nextTask();
    await nextTick();
    expect(change).not.toHaveBeenCalled();
    expect(entries('price')).toEqual(['30', '80']);
  });

  it('puts the inputs back on a reset when the value had not moved', async () => {
    mountView(() => h('form', null, [pair({ name: 'price' })]));
    inputs()[1].value = '55';
    form().reset();
    await nextTask();
    await nextTick();
    expect(entries('price')).toEqual(['20', '80']);
  });
});

const field = (range: boolean, error: boolean): ReturnType<typeof h> =>
  h(
    FormField,
    { id: 'f' },
    {
      label: () => h(Label, null, () => 'Price'),
      hint: () => h(Hint, null, () => 'Per night.'),
      ...(error ? { error: () => h(FieldError, null, () => 'Too high.') } : {}),
      default: () =>
        range ? pair({ ariaLabel: undefined, invalid: error }) : one({ ariaLabel: undefined, invalid: error }),
    },
  );

describe('Slider in a FormField', () => {
  it('one thumb: the input has the control id, the Label names it and the hint describes it', async () => {
    mountView(() => field(false, false));
    await nextTick();
    expect(inputs()[0].id).toBe('f-control');
    expect(document.querySelector('.cck-label')?.getAttribute('for')).toBe('f-control');
    expect(screen.getByRole('slider', { name: 'Price', description: 'Per night.' })).toBe(inputs()[0]);
  });

  it('a range is a group: named by the Label and described by the hints, each thumb by its own label', async () => {
    mountView(() => field(true, false));
    await nextTick();
    const group = screen.getByRole('group', { name: 'Price' });
    expect(group).toBe(root());
    expect(group.getAttribute('aria-describedby')).toBe('f-hint-1');
    expect(screen.getByRole('slider', { name: 'Minimum' })).toBe(inputs()[0]);
    expect(screen.getByRole('slider', { name: 'Maximum' })).toBe(inputs()[1]);
    expect(inputs()[0].hasAttribute('aria-describedby')).toBe(false);
  });

  const written = (range: boolean, id: Ref<string>): ReturnType<typeof h> =>
    h(
      FormField,
      { id: 'f' },
      {
        label: () => h(Label, null, () => 'Price'),
        default: () =>
          h(SliderRoot, { defaultValue: range ? [20, 80] : 40 }, () => [
            h(SliderTrack, null, () =>
              range
                ? [h(SliderThumb, { index: 0 }), h(SliderThumb, { index: 1, id: id.value })]
                : [h(SliderThumb, { id: id.value })],
            ),
            h(SliderValue),
          ]),
      },
    );
  const targets = (): (string | null | undefined)[] => [
    document.querySelector('output')?.getAttribute('for'),
    document.querySelector('.cck-label')?.getAttribute('for'),
  ];

  it('names a thumb id in the input, the output and the Label, and follows a change', async () => {
    const id = ref('vol');
    mountView(() => written(false, id));
    await nextTick();
    expect(inputs()[0].id).toBe('vol');
    expect(targets()).toEqual(['vol', 'vol']);
    id.value = 'gain';
    await nextTick();
    await nextTick();
    expect(inputs()[0].id).toBe('gain');
    expect(targets()).toEqual(['gain', 'gain']);
  });

  it('names the id of the second thumb of a range in the output', async () => {
    mountView(() => written(true, ref('upper')));
    await nextTick();
    expect(inputs()[1].id).toBe('upper');
    expect(targets()[0]).toBe(`${inputs()[0].id} upper`);
  });

  it('moves a written id with its thumb index and drops it when the thumb unmounts', async () => {
    const place = ref<0 | 1>(1);
    const shown = ref(true);
    mountView(() =>
      h(SliderRoot, { defaultValue: [20, 80], ariaLabel: 'Price' }, () => [
        h(SliderTrack, null, () => [
          h(SliderThumb, { index: place.value === 1 ? 0 : 1 }),
          shown.value ? h(SliderThumb, { index: place.value, id: 'mine' }) : null,
        ]),
        h(SliderValue),
      ]),
    );
    const forIds = (): string[] => (document.querySelector('output')?.getAttribute('for') ?? '').split(' ');
    await nextTick();
    expect(forIds()[1]).toBe('mine');
    place.value = 0;
    await nextTick();
    await nextTick();
    expect(forIds()[0]).toBe('mine');
    expect(forIds()[1]).not.toBe('mine');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    shown.value = false;
    await nextTick();
    await nextTick();
    expect(forIds()).not.toContain('mine');
  });

  it('shows invalid after the focus left, and sets touched only when it leaves the whole root', async () => {
    mountView(() => [field(true, true), h('button', { type: 'button' }, 'after')]);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(inputs()[0].hasAttribute('aria-invalid')).toBe(false);
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(inputs()[0].getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Too high.')).toBeTruthy();
  });
});

describe('Slider blur', () => {
  it('emits blur once when the focus leaves the slider, not while it moves between the thumbs', async () => {
    const onBlur = vi.fn();
    mountView(() => [pair({ onBlur }), h('button', { type: 'button' }, 'after')]);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(inputs()[1]);
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(document.activeElement?.textContent).toBe('after');
    expect(onBlur).toHaveBeenCalledExactlyOnceWith(expect.any(FocusEvent));
  });
});

describe('Slider focus(options)', () => {
  it('passes the options on to the first thumb', () => {
    const handle = ref<{ focus(options?: FocusOptions): void } | null>(null);
    mountView(() => pair({ ref: handle }));
    const focus = vi.spyOn(inputs()[0], 'focus');
    handle.value?.focus({ preventScroll: true });
    expect(document.activeElement).toBe(inputs()[0]);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });
});

describe('Slider reset() in the submit handler', () => {
  it('leaves no data-submitted', async () => {
    const handle = ref<{ reset(): void } | null>(null);
    const onSubmit = (event: Event): void => {
      event.preventDefault();
      handle.value?.reset();
    };
    mountView(() => h('form', { onSubmit }, [one({ ref: handle, name: 'volume', defaultValue: 40 })]));
    for (const submit of ['first', 'second']) {
      form().requestSubmit();
      await nextTick();
      expect(root().hasAttribute('data-submitted'), submit).toBe(false);
    }
  });
});
