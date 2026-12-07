// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider, type SliderElement } from '../index';
import { inputs, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Slider render and ref', () => {
  it('routes ref to the root element with the handle, and the Thumb ref to the input', () => {
    const rootRef = createRef<SliderElement>();
    const thumbRef = createRef<HTMLInputElement>();
    render(
      <Slider.Root ref={rootRef} aria-label="Volume" defaultValue={40}>
        <Slider.Track>
          <Slider.Thumb ref={thumbRef} />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(rootRef.current).toBe(root());
    expect(thumbRef.current).toBe(inputs()[0]);
    act(() => {
      rootRef.current?.focus();
    });
    expect(document.activeElement).toBe(inputs()[0]);
  });

  it('sends className and style of a Thumb to the thumb element and the other props to the input', () => {
    render(
      <Slider.Root aria-label="Volume">
        <Slider.Track>
          <Slider.Thumb className="mine" style={{ color: 'red' }} data-x="1" title="t" />
        </Slider.Track>
      </Slider.Root>,
    );
    const thumb = document.querySelector<HTMLElement>('.cck-slider__thumb');
    expect(thumb?.className).toBe('cck-slider__thumb mine');
    expect(thumb?.style.color).toBe('red');
    expect(thumb?.style.getPropertyValue('--slider-thumb-position')).toBe('0%');
    expect(inputs()[0]?.getAttribute('data-x')).toBe('1');
    expect(inputs()[0]?.title).toBe('t');
    expect(thumb?.hasAttribute('data-x')).toBe(false);
  });

  it('does not let the author replace the type, the role or the limits of the input', () => {
    const props = { type: 'text', role: 'switch', min: 5 } as object;
    render(
      <Slider.Root aria-label="Volume" min={0}>
        <Slider.Track>
          <Slider.Thumb {...props} />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(inputs()[0]?.type).toBe('range');
    expect(inputs()[0]?.hasAttribute('role')).toBe(false);
  });

  const element = (tag: string, part: string): ReactElement => {
    const Tag = tag as 'div';
    return <Tag data-from-render={part} />;
  };

  it('renders another element for every part, the element form and the function form', () => {
    render(
      <Slider.Root aria-label="Volume" defaultValue={40} render={element('section', 'root')}>
        <Slider.Track render={element('div', 'track')}>
          <Slider.Range render={(props) => <i {...(props as object)} data-from-render="range" />} />
          <Slider.Thumb render={element('b', 'thumb')} />
        </Slider.Track>
        <Slider.Value render={element('span', 'value')} />
      </Slider.Root>,
    );
    expect(root().tagName).toBe('SECTION');
    expect(root().classList.contains('cck-slider')).toBe(true);
    const track = document.querySelector('.cck-slider__track');
    expect(track?.tagName).toBe('DIV');
    expect(document.querySelector('.cck-slider__range')?.tagName).toBe('I');
    const thumb = document.querySelector('.cck-slider__thumb');
    expect(thumb?.tagName).toBe('B');
    expect(thumb?.querySelector('input')).toBe(inputs()[0]);
    expect(document.querySelector('.cck-slider__value')?.tagName).toBe('SPAN');
  });

  it('throws a clear error for a part outside the Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Slider.Track />)).toThrow('CocoKits: <Slider.Track> must be placed within <Slider.Root>.');
  });
});
