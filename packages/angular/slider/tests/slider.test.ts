import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckSliderImports } from '../index';
import { must, pointer, stubTrack } from './slider-fixtures';

const imports = [...CckSliderImports, ...CckFormFieldImports, ...CckLabelImports];

const sliders = (): HTMLInputElement[] => screen.getAllByRole<HTMLInputElement>('slider');

describe('Slider', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders root > track > (range, thumb > input) and the value part (criterion 7)', async () => {
    const { container } = await render(
      `<cck-slider aria-label="Volume" [value]="25"><input cckSliderThumb /><output cckSliderValue></output></cck-slider>`,
      { imports },
    );
    const root = must(container.querySelector('cck-slider'));
    expect(root.matches('.cck-slider')).toBe(true);
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('aria-label')).toBe(false);
    const track = must(root.querySelector(':scope > .cck-slider__track'));
    expect(track.getAttribute('data-orientation')).toBe('horizontal');
    expect(track.querySelector(':scope > .cck-slider__range')).not.toBeNull();
    const thumb = must(track.querySelector<HTMLElement>(':scope > .cck-slider__thumb'));
    const input = must(thumb.querySelector<HTMLInputElement>(':scope > input.cck-slider__input'));
    expect(input).toBe(screen.getByRole('slider', { name: 'Volume' }));
    expect(input.type).toBe('range');
    expect(input.value).toBe('25');
    expect(thumb.hasAttribute('data-thumb')).toBe(false);
    const output = must(root.querySelector(':scope > output.cck-slider__value'));
    expect(output.textContent).toBe('25');
    expect(output.getAttribute('for')).toBe(input.id);
    expect(output.getAttribute('aria-live')).toBe('off');
    expect(input.hasAttribute('aria-valuetext')).toBe(false);
    expect(input.hasAttribute('aria-orientation')).toBe(false);
  });

  it('writes exactly the three geometry variables (criterion 8)', async () => {
    const { container } = await render(
      `<cck-slider aria-label="Price" [value]="[20, 80]"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports },
    );
    const thumbs = [...container.querySelectorAll<HTMLElement>('.cck-slider__thumb')];
    expect(thumbs.map((thumb) => thumb.style.getPropertyValue('--slider-thumb-position'))).toEqual(['20%', '80%']);
    const range = must(container.querySelector<HTMLElement>('.cck-slider__range'));
    expect(range.style.getPropertyValue('--slider-range-start')).toBe('20%');
    expect(range.style.getPropertyValue('--slider-range-end')).toBe('80%');
    expect(thumbs.map((thumb) => thumb.getAttribute('data-thumb'))).toEqual(['start', 'end']);
    expect(range.style.length).toBe(2);
    expect(thumbs[0].style.length).toBe(1);
  });

  it('is a group with default thumb names and dependent limits for a range', async () => {
    const { container } = await render(
      `<cck-slider aria-label="Price" [value]="[20, 80]"><input cckSliderStartThumb /><input cckSliderEndThumb aria-label="Highest" /></cck-slider>`,
      { imports },
    );
    const root = must(container.querySelector('cck-slider'));
    expect(root.getAttribute('role')).toBe('group');
    expect(root.getAttribute('aria-label')).toBe('Price');
    const [start, end] = [
      screen.getByRole('slider', { name: 'Minimum' }),
      screen.getByRole('slider', { name: 'Highest' }),
    ];
    expect([start.getAttribute('min'), start.getAttribute('max')]).toEqual(['0', '80']);
    expect([end.getAttribute('min'), end.getAttribute('max')]).toEqual(['20', '100']);
  });

  it('shows vertical, read-only and disabled facts', async () => {
    const { container } = await render(
      `<cck-slider aria-label="A" orientation="vertical" readonly [value]="1"><input cckSliderThumb /></cck-slider>
       <cck-slider aria-label="B" disabled><input cckSliderThumb /></cck-slider>`,
      { imports },
    );
    const [a, b] = sliders();
    expect(a.getAttribute('aria-orientation')).toBe('vertical');
    expect(a.getAttribute('aria-readonly')).toBe('true');
    expect(b.disabled).toBe(true);
    const [rootA, rootB] = [...container.querySelectorAll('cck-slider')];
    expect(rootA.hasAttribute('data-readonly')).toBe(true);
    expect(rootA.getAttribute('data-orientation')).toBe('vertical');
    expect(rootB.hasAttribute('data-disabled')).toBe(true);
  });

  it('formats the value text and the aria-valuetext (criterion 6)', async () => {
    await render(
      `<cck-slider aria-label="Price" [value]="[20, 80]" [format]="{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }" locale="en-US">
         <input cckSliderStartThumb /><input cckSliderEndThumb aria-valuetext="up to eighty" /><output cckSliderValue></output>
       </cck-slider>`,
      { imports },
    );
    const [start, end] = sliders();
    expect(start.getAttribute('aria-valuetext')).toBe('$20');
    expect(end.getAttribute('aria-valuetext')).toBe('up to eighty');
    expect(document.querySelector('output')?.textContent).toBe('$20 – $80');
  });

  it('moves the value by keys with one change and one commit each (criterion 5)', async () => {
    const changes: unknown[] = [];
    const commits: unknown[] = [];
    await render(
      `<cck-slider aria-label="V" [(value)]="v" (valueChangeDetails)="changes.push($event)" (valueCommit)="commits.push($event)"><input cckSliderThumb /></cck-slider>`,
      { imports, componentProperties: { v: 40, changes, commits } },
    );
    const input = must(sliders()[0]);
    input.focus();
    const user = userEvent.setup();
    await user.keyboard('{ArrowRight}');
    expect(input.value).toBe('41');
    expect(changes).toEqual([{ value: 41, reason: 'user', event: expect.any(Event) as Event }]);
    expect(commits).toEqual([41]);
    await user.keyboard('{PageUp}');
    expect(input.value).toBe('51');
    await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
    expect(input.value).toBe('41');
    await user.keyboard('{End}');
    expect(input.value).toBe('100');
    await user.keyboard('{Home}');
    expect(input.value).toBe('0');
    expect(commits).toEqual([41, 51, 41, 100, 0]);
  });

  it('leaves a key to a (keydown) listener on the thumb that prevents the default', async () => {
    const changes: unknown[] = [];
    await render(
      `<cck-slider aria-label="V" [value]="40" (valueChangeDetails)="changes.push($event.value)"><input cckSliderThumb (keydown)="onKey($event)" /></cck-slider>`,
      {
        imports,
        componentProperties: {
          changes,
          onKey: (event: KeyboardEvent) => {
            if (event.key === 'ArrowRight') event.preventDefault();
          },
        },
      },
    );
    const input = must(sliders()[0]);
    input.focus();
    const user = userEvent.setup();
    await user.keyboard('{ArrowRight}');
    expect(changes).toEqual([]);
    expect(input.value).toBe('40');
    await user.keyboard('{ArrowLeft}');
    expect(changes).toEqual([39]);
  });

  it('follows the pointer: one commit per drag, none for a press without change (criterion 5)', async () => {
    const changes: unknown[] = [];
    const commits: unknown[] = [];
    const { container } = await render(
      `<cck-slider aria-label="V" [value]="50" (valueChangeDetails)="changes.push($event.value)" (valueCommit)="commits.push($event)"><input cckSliderThumb /></cck-slider>`,
      { imports, componentProperties: { changes, commits } },
    );
    const track = stubTrack(must(container.querySelector('cck-slider')));
    pointer('pointerDown', track, { clientX: 100 });
    pointer('pointerUp', track, { clientX: 100 });
    expect(commits).toEqual([]);
    expect(changes).toEqual([]);
    pointer('pointerDown', track, { clientX: 150 });
    expect(container.querySelector('cck-slider')?.hasAttribute('data-dragging')).toBe(true);
    expect(container.querySelector('.cck-slider__thumb')?.hasAttribute('data-dragging')).toBe(true);
    pointer('pointerMove', track, { clientX: 100 });
    pointer('pointerMove', track, { clientX: 50 });
    pointer('pointerUp', track, { clientX: 50 });
    expect(changes).toEqual([75, 50, 25]);
    expect(commits).toEqual([25]);
    expect(container.querySelector('cck-slider')?.hasAttribute('data-dragging')).toBe(false);
    expect(document.activeElement).toBe(sliders()[0]);
  });

  it('moves the nearer thumb of a range and never emits for a write from outside', async () => {
    const changes: unknown[] = [];
    const { container, rerender } = await render(
      `<cck-slider aria-label="P" [value]="v" (valueChangeDetails)="changes.push($event.value)"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports, componentProperties: { v: [20, 80], changes } },
    );
    const track = stubTrack(must(container.querySelector('cck-slider')));
    pointer('pointerDown', track, { clientX: 180 });
    pointer('pointerUp', track, { clientX: 180 });
    expect(changes).toEqual([[20, 90]]);
    await rerender({ componentProperties: { v: [30, 40], changes }, partialUpdate: true });
    expect(sliders().map((input) => input.value)).toEqual(['30', '40']);
    expect(changes).toHaveLength(1);
  });

  it('takes native input events through the same rules and writes a refused value back (criterion 5)', async () => {
    const changes: unknown[] = [];
    const commits: unknown[] = [];
    await render(
      `<cck-slider aria-label="P" [value]="[20, 80]" (valueChangeDetails)="changes.push($event.value)" (valueCommit)="commits.push($event)"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider>`,
      { imports, componentProperties: { changes, commits } },
    );
    const [start] = sliders();
    const input = must(start);
    for (const value of ['30', '40', '50']) {
      input.value = value;
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(changes).toHaveLength(3);
    expect(commits).toEqual([[50, 80]]);
    input.max = '100';
    input.value = '95';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    expect(input.value).toBe('80');
  });

  it('writes the state value back on a native input event while read-only', async () => {
    const changes: unknown[] = [];
    const commits: unknown[] = [];
    await render(
      `<cck-slider aria-label="V" readonly [value]="40" (valueChangeDetails)="changes.push($event)" (valueCommit)="commits.push($event)"><input cckSliderThumb /></cck-slider>`,
      { imports, componentProperties: { changes, commits } },
    );
    const input = must(sliders()[0]);
    input.value = '70';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(input.value).toBe('40');
    expect(changes).toEqual([]);
    expect(commits).toEqual([]);
    input.focus();
    await userEvent.setup().keyboard('{ArrowRight}');
    expect(input.value).toBe('40');
  });

  it('reports a thumb count that does not match the value (criterion 14)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(`<cck-slider aria-label="x" [value]="[1, 2]"><input cckSliderThumb /></cck-slider>`, { imports });
    expect(error.mock.calls.flat().join(' ')).toContain('pair');
  });

  it('warns once when a single thumb has no name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-slider><input cckSliderThumb /></cck-slider>`, { imports });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('accessible name');
  });

  it('is one control of a form field: one thumb takes the control id, a range is a group (criterion 9)', async () => {
    const { container } = await render(
      `<cck-form-field id="one"><label cckLabel>Volume</label><cck-slider><input cckSliderThumb /></cck-slider></cck-form-field>
       <cck-form-field id="two"><label cckLabel>Price</label><cck-slider [value]="[1, 2]"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider></cck-form-field>`,
      { imports },
    );
    const one = screen.getByRole('slider', { name: 'Volume' });
    expect(one.id).toBe('one-control');
    const group = must(container.querySelector('#two cck-slider'));
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-labelledby')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Price' })).toBe(group);
  });

  it('sets touched only when focus leaves the root, not between thumbs', async () => {
    const { container } = await render(
      `<cck-slider aria-label="P" [value]="[1, 2]"><input cckSliderStartThumb /><input cckSliderEndThumb /></cck-slider><button>after</button>`,
      { imports },
    );
    const root = must(container.querySelector('cck-slider'));
    const user = userEvent.setup();
    await user.tab();
    expect(root.hasAttribute('data-focused')).toBe(true);
    await user.tab();
    expect(root.hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(root.hasAttribute('data-touched')).toBe(true);
    expect(root.hasAttribute('data-focused')).toBe(false);
  });
});
