// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider, SliderMark, SliderMarks } from '../index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const marks = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-slider__mark')];

function Automatic(props: { readonly step?: number }): ReactElement {
  return (
    <Slider.Root aria-label="Level" defaultValue={40} step={props.step ?? 10}>
      <Slider.Track>
        <Slider.Range />
        <Slider.Marks />
        <Slider.Thumb />
      </Slider.Track>
    </Slider.Root>
  );
}

describe('Slider.Marks', () => {
  it('draws one mark at every step, hidden from assistive technology, with the places and the range', () => {
    render(<Automatic />);
    const box = document.querySelector('.cck-slider__marks');
    expect(box?.getAttribute('aria-hidden')).toBe('true');
    expect(box?.getAttribute('data-orientation')).toBe('horizontal');
    expect(marks()).toHaveLength(11);
    expect(marks()[1]?.style.getPropertyValue('--slider-mark-position')).toBe('10%');
    expect(marks().map((mark) => mark.hasAttribute('data-in-range'))).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
    ]);
    expect(box?.parentElement?.className).toContain('cck-slider__track');
  });

  it('marks only the values between the two thumbs of a range', () => {
    render(
      <Slider.Root aria-label="Price" defaultValue={[20, 60]} step={10}>
        <Slider.Track>
          <Slider.Marks />
          <Slider.Thumb index={0} />
          <Slider.Thumb index={1} />
        </Slider.Track>
      </Slider.Root>,
    );
    const inRange = marks().flatMap((mark, n) => (mark.hasAttribute('data-in-range') ? [n * 10] : []));
    expect(inRange).toEqual([20, 30, 40, 50, 60]);
  });

  it('draws the written marks with their labels and no automatic ones', () => {
    render(
      <Slider.Root aria-label="Level" defaultValue={30}>
        <Slider.Track>
          <Slider.Marks>
            <Slider.Mark value={0}>Low</Slider.Mark>
            <Slider.Mark value={25}>25</Slider.Mark>
            <Slider.Mark value={100} />
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(marks().map((mark) => mark.textContent)).toEqual(['Low', '25', '']);
    expect(marks()[1]?.style.getPropertyValue('--slider-mark-position')).toBe('25%');
    expect(marks()[1]?.hasAttribute('data-in-range')).toBe(true);
    expect(marks()[2]?.hasAttribute('data-in-range')).toBe(false);
  });

  it('follows the root facts: orientation and disabled', () => {
    render(
      <Slider.Root aria-label="Level" orientation="vertical" disabled defaultValue={0}>
        <Slider.Track>
          <Slider.Marks>
            <Slider.Mark value={50} />
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(marks()[0]?.getAttribute('data-orientation')).toBe('vertical');
    expect(marks()[0]?.hasAttribute('data-disabled')).toBe(true);
  });

  it('hides a mark outside the scale and warns once in development', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Slider.Root aria-label="Level">
        <Slider.Track>
          <Slider.Marks>
            <Slider.Mark value={150}>150</Slider.Mark>
            <Slider.Mark value={Number.NaN} />
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(marks().every((mark) => mark.hasAttribute('hidden'))).toBe(true);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[0]?.[0])).toContain('outside the scale');
  });

  it('warns once for more than 100 automatic marks, and not for 51', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { unmount } = render(<Automatic step={2} />);
    expect(warn).not.toHaveBeenCalled();
    unmount();
    render(<Automatic step={1} />);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('automatic marks');
  });

  it('merges className, style and native props, and routes ref and render', () => {
    const boxRef = createRef<HTMLElement>();
    const markRef = createRef<HTMLElement>();
    render(
      <Slider.Root aria-label="Level" defaultValue={10}>
        <Slider.Track>
          <Slider.Marks className="mine" data-x="1" ref={boxRef}>
            <Slider.Mark value={10} className="m" ref={markRef} style={{ color: 'red' }} />
            <Slider.Mark value={20} render={<i />} />
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(boxRef.current?.className).toBe('cck-slider__marks mine');
    expect(boxRef.current?.getAttribute('data-x')).toBe('1');
    expect(markRef.current?.className).toBe('cck-slider__mark m');
    expect(markRef.current?.style.color).toBe('red');
    expect(markRef.current?.style.getPropertyValue('--slider-mark-position')).toBe('10%');
    expect(marks()[1]?.localName).toBe('i');
  });

  it('is on the Slider namespace and the flat names, and needs a Root', () => {
    expect(Slider.Marks).toBe(SliderMarks);
    expect(Slider.Mark).toBe(SliderMark);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Slider.Marks />)).toThrow('must be placed within <Slider.Root>');
  });
});
