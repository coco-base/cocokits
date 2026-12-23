// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { must } from '../../internal/tests/choice-helpers';
import { mountView } from '../../internal/tests/mount-helpers';
import { SliderRoot, SliderThumb, SliderTrack, SliderValue } from '../index';
import { inputs, one, pair, root, values } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Slider DOM contract', () => {
  it('renders root > track > (range, thumb > input), then the value, with the classes of the anatomy', () => {
    mountView(() => one({ defaultValue: 25 }));
    const element = root();
    expect(element.tagName).toBe('DIV');
    expect(element.children).toHaveLength(2);
    const [track, value] = [...element.children];
    expect(track.className).toBe('cck-slider__track');
    expect(track.tagName).toBe('SPAN');
    expect([...track.children].map((child) => child.className)).toEqual(['cck-slider__range', 'cck-slider__thumb']);
    const thumb = must(track.querySelector('.cck-slider__thumb'));
    expect(thumb.tagName).toBe('SPAN');
    expect(thumb.querySelector(':scope > input.cck-slider__input')).toBe(inputs()[0]);
    expect(value.tagName).toBe('OUTPUT');
    expect(value.className).toBe('cck-slider__value');
    expect(value.getAttribute('aria-live')).toBe('off');
    expect(value.getAttribute('for')).toBe(inputs()[0].id);
    expect(value.textContent).toBe('25');
  });

  it('shows only the value text in the Value part: a slot text under `as` does not replace it', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume', defaultValue: 25 }, () => [
        h(SliderTrack, null, () => h(SliderThumb)),
        h(SliderValue, { as: 'strong' }, () => 'mine'),
      ]),
    );
    expect(document.querySelector('.cck-slider__value')?.textContent).toBe('25');
  });

  it('writes the value text into the `asChild` host of the Value part, also after a change', async () => {
    const value = ref(25);
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume', modelValue: value.value }, () => [
        h(SliderTrack, null, () => h(SliderThumb)),
        h(SliderValue, { asChild: true }, () => h('span')),
      ]),
    );
    const host = must(document.querySelector('.cck-slider__value'));
    expect(host.tagName).toBe('SPAN');
    expect(host.textContent).toBe('25');
    value.value = 40;
    await nextTick();
    expect(host.textContent).toBe('40');
  });

  it('writes only the three geometry variables as inline style', () => {
    mountView(() => one({ defaultValue: 25 }));
    expect(document.querySelector('.cck-slider__thumb')?.getAttribute('style')).toBe('--slider-thumb-position: 25%;');
    expect(document.querySelector('.cck-slider__range')?.getAttribute('style')).toBe(
      '--slider-range-start: 0%; --slider-range-end: 25%;',
    );
    expect(root().hasAttribute('style')).toBe(false);
    expect(document.querySelector('.cck-slider__track')?.hasAttribute('style')).toBe(false);
    expect(inputs()[0].hasAttribute('style')).toBe(false);
  });

  it('puts a range in place from the value: the two variables and `data-thumb`', () => {
    mountView(() => pair());
    const thumbs = [...document.querySelectorAll('.cck-slider__thumb')];
    expect(thumbs.map((thumb) => thumb.getAttribute('style'))).toEqual([
      '--slider-thumb-position: 20%;',
      '--slider-thumb-position: 80%;',
    ]);
    expect(thumbs.map((thumb) => thumb.getAttribute('data-thumb'))).toEqual(['start', 'end']);
    expect(document.querySelector('.cck-slider__range')?.getAttribute('style')).toBe(
      '--slider-range-start: 20%; --slider-range-end: 80%;',
    );
    expect(document.querySelector('output')?.textContent).toBe('20 – 80');
  });

  it('has the group role only with two thumbs, and no data-thumb with one', () => {
    const view = mountView(() => one());
    expect(root().hasAttribute('role')).toBe(false);
    expect(document.querySelector('.cck-slider__thumb')?.hasAttribute('data-thumb')).toBe(false);
    view.unmount();
    mountView(() => pair());
    expect(screen.getByRole('group', { name: 'Price' })).toBe(root());
  });

  it('renders data-orientation always, and aria-orientation only while vertical', async () => {
    const orientation = ref('horizontal');
    mountView(() => one({ orientation: orientation.value }));
    expect(root().getAttribute('data-orientation')).toBe('horizontal');
    expect(inputs()[0].hasAttribute('aria-orientation')).toBe(false);
    orientation.value = 'vertical';
    await nextTick();
    for (const part of ['', '__track', '__range', '__thumb', '__value']) {
      expect(document.querySelector(`.cck-slider${part}`)?.getAttribute('data-orientation')).toBe('vertical');
    }
    expect(inputs()[0].getAttribute('aria-orientation')).toBe('vertical');
  });

  it('shows the form facts as data attributes and aria-readonly', () => {
    mountView(() =>
      one({
        disabled: true,
        readonly: true,
        required: true,
        invalid: true,
        pending: true,
        touched: true,
        dirty: true,
        submitted: true,
      }),
    );
    for (const name of ['disabled', 'readonly', 'required', 'invalid', 'pending', 'touched', 'dirty', 'submitted']) {
      expect(root().hasAttribute(`data-${name}`), name).toBe(true);
    }
    expect(inputs()[0].disabled).toBe(true);
    expect(inputs()[0].getAttribute('aria-readonly')).toBe('true');
    expect(inputs()[0].getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.cck-slider__track')?.hasAttribute('data-disabled')).toBe(true);
  });

  it('marks data-focused while a thumb has the focus', async () => {
    mountView(() => pair());
    expect(root().hasAttribute('data-focused')).toBe(false);
    inputs()[1].focus();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(true);
  });

  it('hides the root with the native hidden attribute', () => {
    mountView(() => one({ hidden: true }));
    expect(root().hidden).toBe(true);
  });

  it('gives the native inputs their limits, the step and the value', () => {
    mountView(() => pair({ min: 0, max: 100, step: 5, minStepsBetweenThumbs: 2 }));
    const [start, end] = inputs();
    expect([start.min, start.max, start.step, start.value]).toEqual(['0', '70', '5', '20']);
    expect([end.min, end.max, end.step, end.value]).toEqual(['30', '100', '5', '80']);
  });
});

describe('Slider names', () => {
  it('names one thumb by aria-labelledby', () => {
    mountView(() => [
      h('span', { id: 'cap' }, 'Brightness'),
      h(SliderRoot, { ariaLabelledby: 'cap' }, () => h(SliderTrack, null, () => h(SliderThumb))),
    ]);
    expect(screen.getByRole('slider', { name: 'Brightness' })).toBe(inputs()[0]);
  });

  it('names the two thumbs Minimum and Maximum, an author name winning', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Price', defaultValue: [10, 90] }, () =>
        h(SliderTrack, null, () => [h(SliderThumb, { index: 0, ariaLabel: 'From' }), h(SliderThumb, { index: 1 })]),
      ),
    );
    expect(screen.getByRole('slider', { name: 'From' })).toBe(inputs()[0]);
    expect(screen.getByRole('slider', { name: 'Maximum' })).toBe(inputs()[1]);
  });

  it('writes aria-valuetext only with `format`, and an author text wins', async () => {
    const format = ref<object | undefined>(undefined);
    const text = ref<string | undefined>(undefined);
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Price', defaultValue: 20, format: format.value, locale: 'en-US' }, () =>
        h(SliderTrack, null, () => h(SliderThumb, { ariaValuetext: text.value })),
      ),
    );
    expect(inputs()[0].hasAttribute('aria-valuetext')).toBe(false);
    format.value = { style: 'currency', currency: 'USD' };
    await nextTick();
    expect(inputs()[0].getAttribute('aria-valuetext')).toBe('$20.00');
    text.value = 'twenty dollars';
    await nextTick();
    expect(inputs()[0].getAttribute('aria-valuetext')).toBe('twenty dollars');
  });

  it('formats the Value text in the locale: de-DE currency', () => {
    mountView(() =>
      one({
        defaultValue: 1234.5,
        max: 2000,
        step: 0.5,
        format: { style: 'currency', currency: 'EUR' },
        locale: 'de-DE',
      }),
    );
    expect(document.querySelector('output')?.textContent).toBe(
      new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(1234.5),
    );
  });

  it('warns once in development for one thumb with no name', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => h(SliderRoot, null, () => h(SliderTrack, null, () => h(SliderThumb))));
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    vi.useRealTimers();
    expect(
      warn.mock.calls.map(([text]) => String(text)).filter((text) => text.includes('no accessible name')),
    ).toHaveLength(1);
  });
});

describe('Slider development messages', () => {
  it('logs each error and warning once, also when another is added or it comes back', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const step = ref(1);
    mountView(() => one({ modelValue: [20, 80], step: step.value }));
    await nextTick();
    for (const next of [0, 1, 0]) {
      step.value = next;
      await nextTick();
    }
    expect(error).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe('Slider value from outside', () => {
  it.each([
    [
      [80, 20],
      ['20', '80'],
    ],
    [
      [50, 52],
      ['50', '52'],
    ],
    [
      [95, 99],
      ['95', '99'],
    ],
  ])('sorts and keeps a pair %j', (value, expected) => {
    mountView(() => pair({ modelValue: value }));
    expect(values()).toEqual(expected);
  });

  it('keeps the distance of minStepsBetweenThumbs from a pair that is too close', () => {
    mountView(() => pair({ modelValue: [50, 52], minStepsBetweenThumbs: 10 }));
    expect(values()).toEqual(['50', '60']);
  });

  it('clamps to the last grid point and snaps', () => {
    mountView(() => one({ modelValue: 99, min: 0, max: 10, step: 3 }));
    expect(values()).toEqual(['9']);
  });

  it('reports a number given to two thumbs and a pair given to one, with the fix', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const first = mountView(() => pair({ modelValue: 30 }));
    await nextTick();
    first.unmount();
    mountView(() => one({ modelValue: [20, 80] }));
    await nextTick();
    const texts = error.mock.calls.map(([text]) => String(text));
    expect(texts.some((text) => text.includes('2 thumb(s) were written'))).toBe(true);
    expect(texts.some((text) => text.includes('1 thumb(s) were written'))).toBe(true);
  });

  it('shows one thumb at min for a value that is not a number, and emits nothing', () => {
    const change = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => one({ modelValue: Number.NaN, min: 5, max: 50, 'onUpdate:modelValue': change }));
    expect(values()).toEqual(['5']);
    expect(change).not.toHaveBeenCalled();
  });
});
