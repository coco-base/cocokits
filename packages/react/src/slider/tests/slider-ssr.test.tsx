// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Slider } from '../index';
import { One, Pair } from './fixtures';

describe('Slider on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders one thumb already in place', () => {
    const html = renderToString(<One defaultValue={25} />);
    expect(html).toContain('--slider-thumb-position:25%');
    expect(html).toContain('--slider-range-start:0%;--slider-range-end:25%');
    expect(html).toContain('<output');
    expect(html).toContain('type="range"');
    expect(html).toContain('value="25"');
    expect(html).toContain('data-orientation="horizontal"');
  });

  it('renders a range with the thumbs in place, start before end, the group role and the default names', () => {
    const html = renderToString(<Pair />);
    expect(html).toContain('role="group"');
    expect(html).toContain('data-thumb="start"');
    expect(html.indexOf('data-thumb="start"')).toBeLessThan(html.indexOf('data-thumb="end"'));
    expect(html).toContain('--slider-thumb-position:20%');
    expect(html).toContain('--slider-thumb-position:80%');
    expect(html).toContain('--slider-range-start:20%;--slider-range-end:80%');
    expect(html).toContain('aria-label="Minimum"');
    expect(html).toContain('aria-label="Maximum"');
    expect(html).toContain('20 – 80');
  });

  it('gives every id once, and the output points at the two inputs', () => {
    const html = renderToString(<Pair />);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(html).toContain(`for="${ids.join(' ')}"`);
  });
});

describe('Slider marks on the server', () => {
  it('renders the automatic and the written marks in place, with the range state', () => {
    const html = renderToString(
      <Slider.Root aria-label="Level" defaultValue={40} step={25}>
        <Slider.Track>
          <Slider.Marks />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(html).toContain('class="cck-slider__marks"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('--slider-mark-position:50%');
    expect((html.match(/data-in-range/g) ?? []).length).toBe(3);
    const written = renderToString(
      <Slider.Root aria-label="Level" defaultValue={40}>
        <Slider.Track>
          <Slider.Marks>
            <Slider.Mark value={75}>High</Slider.Mark>
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    );
    expect(written).toContain('--slider-mark-position:75%');
    expect(written).toContain('>High</span>');
    expect(written).not.toContain('data-in-range');
  });
});
