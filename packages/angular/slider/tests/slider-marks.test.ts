import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckSliderImports } from '../index';
import { must, pointer, stubTrack } from './slider-fixtures';

const imports = [...CckSliderImports];

const marksOf = (root: ParentNode): HTMLElement[] => [...root.querySelectorAll<HTMLElement>('.cck-slider__mark')];
const positions = (marks: HTMLElement[]): string[] =>
  marks.map((mark) => mark.style.getPropertyValue('--slider-mark-position'));

describe('Slider marks (criteria 25, 26, 28)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('showTickMarks draws one empty mark per step inside the track, after the range and before the thumb', async () => {
    const { container } = await render(
      `<cck-slider showTickMarks [step]="25" aria-label="Level" [value]="50"><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    const track = must(container.querySelector('.cck-slider__track'));
    const kids = [...track.children].map((child) => child.className.split(' ')[0]);
    expect(kids).toEqual(['cck-slider__range', 'cck-slider__marks', 'cck-slider__thumb']);
    const marks = must(track.querySelector(':scope > .cck-slider__marks'));
    expect(marks.getAttribute('aria-hidden')).toBe('true');
    expect(marks.hasAttribute('role')).toBe(false);
    const list = marksOf(marks);
    expect(positions(list)).toEqual(['0%', '25%', '50%', '75%', '100%']);
    expect(list.map((mark) => mark.textContent)).toEqual(['', '', '', '', '']);
    expect(list.map((mark) => mark.hasAttribute('data-in-range'))).toEqual([true, true, true, false, false]);
    expect(list.every((mark) => mark.style.length === 1)).toBe(true);
    expect(list.every((mark) => mark.getAttribute('data-orientation') === 'horizontal')).toBe(true);
  });

  it('draws no marks part with neither showTickMarks nor a mark', async () => {
    const { container } = await render(`<cck-slider aria-label="Level"><input cckSliderThumb /></cck-slider>`, {
      imports,
    });
    expect(container.querySelector('.cck-slider__marks')).toBeNull();
  });

  it('projects written marks with their labels into the marks part and follows the value', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<cck-slider aria-label="Level" [value]="49">
        <cck-slider-mark [value]="0">0</cck-slider-mark>
        <cck-slider-mark [value]="50">Half</cck-slider-mark>
        <cck-slider-mark [value]="100">100</cck-slider-mark>
        <input cckSliderThumb />
      </cck-slider>`,
      { imports },
    );
    const marks = must(container.querySelector('.cck-slider__track > .cck-slider__marks'));
    const list = marksOf(marks);
    expect(list.map((mark) => mark.tagName)).toEqual(['CCK-SLIDER-MARK', 'CCK-SLIDER-MARK', 'CCK-SLIDER-MARK']);
    expect(list.map((mark) => mark.textContent)).toEqual(['0', 'Half', '100']);
    expect(list.some((mark) => mark.hasAttribute('value'))).toBe(false);
    expect(positions(list)).toEqual(['0%', '50%', '100%']);
    expect(list.map((mark) => mark.hasAttribute('data-in-range'))).toEqual([true, false, false]);
    must(container.querySelector<HTMLInputElement>('input')).focus();
    await user.keyboard('{ArrowRight}');
    expect(list.map((mark) => mark.hasAttribute('data-in-range'))).toEqual([true, true, false]);
  });

  it('a written mark replaces the automatic marks and showTickMarks beside it warns once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = await render(
      `<cck-slider showTickMarks aria-label="Level"><cck-slider-mark [value]="50"></cck-slider-mark><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    expect(marksOf(container)).toHaveLength(1);
    const messages = warn.mock.calls.map(([message]) => String(message)).filter((m) => m.includes('showTickMarks'));
    expect(messages).toHaveLength(1);
  });

  it('reads the text of a mark value as a number', async () => {
    const { container } = await render(
      `<cck-slider aria-label="Level"><cck-slider-mark value="50">Half</cck-slider-mark><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    const mark = must(marksOf(container)[0]);
    expect(positions([mark])).toEqual(['50%']);
    expect(mark.hasAttribute('hidden')).toBe(false);
  });

  it('hides a mark outside the scale and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = await render(
      `<cck-slider aria-label="Level"><cck-slider-mark [value]="150"></cck-slider-mark><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    expect(must(marksOf(container)[0]).hasAttribute('hidden')).toBe(true);
    expect(warn.mock.calls.some(([message]) => String(message).includes('mark 150'))).toBe(true);
  });

  it('gives no warning for 51 automatic marks', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-slider showTickMarks [step]="2" aria-label="Level"><input cckSliderThumb /></cck-slider>`, {
      imports,
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('warns once for more than 100 automatic marks', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-slider showTickMarks aria-label="Level"><input cckSliderThumb /></cck-slider>`, { imports });
    expect(warn.mock.calls.filter(([message]) => String(message).includes('automatic marks'))).toHaveLength(1);
  });

  it('marks a range between its thumbs', async () => {
    const { container } = await render(
      `<cck-slider showTickMarks [step]="10" aria-label="Price" [value]="[20, 60]"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports },
    );
    const inRange = marksOf(container).map((mark) => mark.hasAttribute('data-in-range'));
    expect(inRange.map(Number).join('')).toBe('00111110000');
  });

  it('a press on a mark label moves the nearest thumb (criterion 28)', async () => {
    const onChange = vi.fn();
    const { container } = await render(
      `<cck-slider aria-label="Level" [value]="0" (valueChangeDetails)="onChange($event.value)">
        <cck-slider-mark [value]="75">Three quarters</cck-slider-mark>
        <input cckSliderThumb />
      </cck-slider>`,
      { imports, componentProperties: { onChange } },
    );
    stubTrack(must(container.querySelector('cck-slider')));
    pointer('pointerDown', must(container.querySelector('cck-slider-mark')), { clientX: 150 });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(75);
    expect(document.activeElement).toBe(container.querySelector('input'));
  });
  it('data-disabled and data-orientation follow the root on written and automatic marks (criterion 25)', async () => {
    const { container } = await render(
      `<cck-slider disabled orientation="vertical" aria-label="A"><cck-slider-mark [value]="0"></cck-slider-mark><cck-slider-mark [value]="50"></cck-slider-mark><input cckSliderThumb /></cck-slider>
       <cck-slider disabled showTickMarks [step]="50" aria-label="B"><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    const list = marksOf(container);
    expect(list).toHaveLength(5);
    expect(list.every((mark) => mark.hasAttribute('data-disabled'))).toBe(true);
    expect(list.slice(0, 2).every((mark) => mark.getAttribute('data-orientation') === 'vertical')).toBe(true);
  });

  it('marks register through DI, not content queries (criterion 26)', () => {
    for (const file of ['slider.ts', 'slider-mark.ts']) {
      const source = readFileSync(join(process.cwd(), 'slider', file), 'utf8');
      expect(source, file).not.toMatch(/contentChildren|ContentChildren/i);
    }
  });
});
