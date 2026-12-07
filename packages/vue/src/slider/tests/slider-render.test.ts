// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, nextTick, useTemplateRef } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { SliderRange, SliderRoot, SliderThumb, SliderTrack, SliderValue } from '../index';
import { inputs, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Handle {
  readonly element: Element | null;
  focus: () => void;
  reset: () => void;
}

describe('Slider handle, attrs and as', () => {
  it('exposes the root element, focus() and reset()', async () => {
    let handle: Handle | null = null;
    const Host = defineComponent({
      setup() {
        const slider = useTemplateRef<Handle>('slider');
        return () => {
          handle = slider.value;
          return h(SliderRoot, { ref: 'slider', ariaLabel: 'Volume', defaultValue: 40 }, () =>
            h(SliderTrack, null, () => h(SliderThumb)),
          );
        };
      },
    });
    mountView(() => h(Host));
    await nextTick();
    await nextTick();
    const found = handle as Handle | null;
    expect(found).not.toBeNull();
    expect(found?.element).toBe(root());
    found?.focus();
    expect(document.activeElement).toBe(inputs()[0]);
    expect(() => found?.reset()).not.toThrow();
  });

  it('sends class and style of a Thumb to the thumb element and the other attributes to the input', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume' }, () =>
        h(SliderTrack, null, () =>
          h(SliderThumb, { class: 'mine', style: { color: 'red' }, 'data-x': '1', title: 't', id: 'own' }),
        ),
      ),
    );
    const thumb = document.querySelector<HTMLElement>('.cck-slider__thumb');
    expect([...(thumb?.classList ?? [])].sort()).toEqual(['cck-slider__thumb', 'mine']);
    expect(thumb?.style.color).toBe('red');
    expect(thumb?.style.getPropertyValue('--slider-thumb-position')).toBe('0%');
    expect(inputs()[0].getAttribute('data-x')).toBe('1');
    expect(inputs()[0].title).toBe('t');
    expect(inputs()[0].id).toBe('own');
    expect(thumb?.hasAttribute('data-x')).toBe(false);
  });

  it('does not let the author replace the type or the role of the input', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume' }, () =>
        h(SliderTrack, null, () => h(SliderThumb, { type: 'text', role: 'switch' })),
      ),
    );
    expect(inputs()[0].type).toBe('range');
    expect(inputs()[0].hasAttribute('role')).toBe(false);
  });

  it('renders another element for every part with `as`', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume', defaultValue: 40, as: 'section' }, () => [
        h(SliderTrack, { as: 'div' }, () => [h(SliderRange, { as: 'i' }), h(SliderThumb, { as: 'b' })]),
        h(SliderValue, { as: 'span' }),
      ]),
    );
    expect(root().tagName).toBe('SECTION');
    expect(root().classList.contains('cck-slider')).toBe(true);
    expect(document.querySelector('.cck-slider__track')?.tagName).toBe('DIV');
    expect(document.querySelector('.cck-slider__range')?.tagName).toBe('I');
    const thumb = document.querySelector('.cck-slider__thumb');
    expect(thumb?.tagName).toBe('B');
    expect(thumb?.querySelector('input')).toBe(inputs()[0]);
    expect(document.querySelector('.cck-slider__value')?.tagName).toBe('SPAN');
  });

  it('merges a Thumb onto its child with asChild and puts the input inside it', () => {
    mountView(() =>
      h(SliderRoot, { ariaLabel: 'Volume' }, () =>
        h(SliderTrack, null, () => h(SliderThumb, { asChild: true }, () => h('em'))),
      ),
    );
    const thumb = document.querySelector('.cck-slider__thumb');
    expect(thumb?.tagName).toBe('EM');
    expect(thumb?.querySelector(':scope > input')).toBe(inputs()[0]);
  });

  it('throws a clear error for a part outside the Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(SliderTrack))).toThrow('CocoKits: <SliderTrack> must be used inside <SliderRoot>.');
  });
});
