// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider } from '../index';
import { must } from '../../internal/tests/choice-fixtures';
import { inputs, One, Pair, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Slider DOM contract', () => {
  it('renders root > track > (range, thumb > input), then the value, with the classes of the anatomy', () => {
    render(
      <StrictMode>
        <One defaultValue={25} />
      </StrictMode>,
    );
    const element = root();
    expect(element.tagName).toBe('DIV');
    expect(element.children).toHaveLength(2);
    const track = element.children[0];
    const value = element.children[1];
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

  it('writes only the three geometry variables as inline style', () => {
    render(<One defaultValue={25} />);
    expect(document.querySelector('.cck-slider__thumb')?.getAttribute('style')).toBe('--slider-thumb-position: 25%;');
    expect(document.querySelector('.cck-slider__range')?.getAttribute('style')).toBe(
      '--slider-range-start: 0%; --slider-range-end: 25%;',
    );
    expect(root().hasAttribute('style')).toBe(false);
    expect(document.querySelector('.cck-slider__track')?.hasAttribute('style')).toBe(false);
    expect(inputs()[0].hasAttribute('style')).toBe(false);
  });

  it('puts a range in place from the value: the two variables and `data-thumb`', () => {
    render(<Pair />);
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
    const { unmount } = render(<One />);
    expect(root().hasAttribute('role')).toBe(false);
    expect(document.querySelector('.cck-slider__thumb')?.hasAttribute('data-thumb')).toBe(false);
    unmount();
    render(<Pair />);
    expect(screen.getByRole('group', { name: 'Price' })).toBe(root());
  });

  it('renders data-orientation always, and aria-orientation only while vertical', () => {
    const { rerender } = render(<One />);
    expect(root().getAttribute('data-orientation')).toBe('horizontal');
    expect(inputs()[0].hasAttribute('aria-orientation')).toBe(false);
    rerender(<One orientation="vertical" />);
    for (const part of ['', '__track', '__range', '__thumb', '__value']) {
      expect(document.querySelector(`.cck-slider${part}`)?.getAttribute('data-orientation')).toBe('vertical');
    }
    expect(inputs()[0].getAttribute('aria-orientation')).toBe('vertical');
  });

  it('shows the form facts as data attributes and aria-readonly', () => {
    render(<One disabled readOnly required invalid pending touched dirty submitted />);
    for (const name of ['disabled', 'readonly', 'required', 'invalid', 'pending', 'touched', 'dirty', 'submitted']) {
      expect(root().hasAttribute(`data-${name}`), name).toBe(true);
    }
    expect(inputs()[0].disabled).toBe(true);
    expect(inputs()[0].getAttribute('aria-readonly')).toBe('true');
    expect(inputs()[0].getAttribute('aria-invalid')).toBe('true');
    expect(document.querySelector('.cck-slider__track')?.hasAttribute('data-disabled')).toBe(true);
  });

  it('marks data-focused while a thumb has the focus', () => {
    render(<Pair />);
    expect(root().hasAttribute('data-focused')).toBe(false);
    act(() => {
      inputs()[1].focus();
    });
    expect(root().hasAttribute('data-focused')).toBe(true);
  });

  it('hides the root with the native hidden attribute', () => {
    render(<One hidden />);
    expect(root().hidden).toBe(true);
  });

  it('gives the native inputs their limits, the step and the value', () => {
    render(<Pair min={0} max={100} step={5} minStepsBetweenThumbs={2} />);
    const [start, end] = inputs();
    expect([start.min, start.max, start.step, start.value]).toEqual(['0', '70', '5', '20']);
    expect([end.min, end.max, end.step, end.value]).toEqual(['30', '100', '5', '80']);
  });
});

describe('Slider names', () => {
  it('names one thumb by aria-label, aria-labelledby and a caption', () => {
    render(
      <>
        <span id="cap">Brightness</span>
        <Slider.Root aria-labelledby="cap">
          <Slider.Track>
            <Slider.Thumb />
          </Slider.Track>
        </Slider.Root>
      </>,
    );
    expect(screen.getByRole('slider', { name: 'Brightness' })).toBe(inputs()[0]);
  });

  it('names the two thumbs Minimum and Maximum, an author name winning', () => {
    render(
      <Slider.Root aria-label="Price" defaultValue={[10, 90]}>
        <Slider.Track>
          <Slider.Thumb index={0} aria-label="From" />
          <Slider.Thumb index={1} />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(screen.getByRole('slider', { name: 'From' })).toBe(inputs()[0]);
    expect(screen.getByRole('slider', { name: 'Maximum' })).toBe(inputs()[1]);
  });

  it('writes aria-valuetext only with `format`, and an author text wins', () => {
    const { rerender } = render(<One defaultValue={20} />);
    expect(inputs()[0].hasAttribute('aria-valuetext')).toBe(false);
    rerender(<One defaultValue={20} format={{ style: 'currency', currency: 'USD' }} locale="en-US" />);
    expect(inputs()[0].getAttribute('aria-valuetext')).toBe('$20.00');
    expect(document.querySelector('output')?.textContent).toBe('$20.00');
    rerender(
      <Slider.Root aria-label="Price" defaultValue={20} format={{ style: 'currency', currency: 'USD' }}>
        <Slider.Track>
          <Slider.Thumb aria-valuetext="twenty dollars" />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(inputs()[0].getAttribute('aria-valuetext')).toBe('twenty dollars');
  });

  it('formats in the locale: de-DE currency', () => {
    render(
      <One
        defaultValue={1234.5}
        max={2000}
        step={0.5}
        format={{ style: 'currency', currency: 'EUR' }}
        locale="de-DE"
      />,
    );
    expect(document.querySelector('output')?.textContent).toBe(
      new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(1234.5),
    );
  });

  it('warns once in development for one thumb with no name', () => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Slider.Root>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    vi.advanceTimersToNextFrame();
    vi.advanceTimersToNextFrame();
    vi.useRealTimers();
    expect(
      warn.mock.calls.map(([text]) => String(text)).filter((text) => text.includes('no accessible name')),
    ).toHaveLength(1);
  });
});

describe('Slider development messages', () => {
  const texts = (spy: { mock: { calls: unknown[][] } }, part: string): string[] =>
    spy.mock.calls.map(([text]) => String(text)).filter((text) => text.includes(part));

  it('logs each error and warning once, also when another is added or one comes back', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { rerender } = render(
      <StrictMode>
        <One value={[20, 80]} />
      </StrictMode>,
    );
    for (const step of [0, 1, 0]) {
      rerender(
        <StrictMode>
          <One value={[20, 80]} step={step} />
        </StrictMode>,
      );
    }
    expect(texts(error, '1 thumb(s) were written')).toHaveLength(1);
    expect(texts(warn, 'step')).toHaveLength(1);
  });
});

describe('Slider.Value', () => {
  it('shows the value text, and takes no children of its own', () => {
    render(
      <Slider.Root aria-label="Volume" defaultValue={40}>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
        <Slider.Value />
        {/* @ts-expect-error `children` is not a prop of the Value. */}
        <Slider.Value>own text</Slider.Value>
      </Slider.Root>,
    );
    expect([...document.querySelectorAll('output')].map((output) => output.textContent)).toEqual(['40', '40']);
  });
});

describe('Slider value from outside', () => {
  const shown = (): string[] => inputs().map((input) => input.value);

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
  ] as const)('sorts and keeps a pair %j', (value, expected) => {
    render(<Pair value={value} />);
    expect(shown()).toEqual([...expected]);
  });

  it('keeps the distance of minStepsBetweenThumbs from a pair that is too close', () => {
    render(<Pair value={[50, 52]} minStepsBetweenThumbs={10} />);
    expect(shown()).toEqual(['50', '60']);
  });

  it('clamps to the last grid point and snaps', () => {
    render(<One value={99} min={0} max={10} step={3} />);
    expect(shown()).toEqual(['9']);
  });

  it('reports a number given to two thumbs and a pair given to one, with the fix', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<Pair value={30} />);
    cleanup();
    render(<One value={[20, 80]} />);
    const texts = error.mock.calls.map(([text]) => String(text));
    expect(texts.some((text) => text.includes('2 thumb(s) were written'))).toBe(true);
    expect(texts.some((text) => text.includes('1 thumb(s) were written'))).toBe(true);
  });

  it('shows one thumb at min for a value that is not a number, and emits nothing', () => {
    const onValueChange = vi.fn();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(<One value={Number.NaN} min={5} max={50} onValueChange={onValueChange} />);
    expect(shown()).toEqual(['5']);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
