import { Component, NgZone, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CckDatePickerImports } from '@cocokits/angular/date-picker';
import { CckTimeFieldImports } from '@cocokits/angular/time-field';
import { CckTimePickerImports } from '@cocokits/angular/time-picker';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports } from '../index';
import { Composition } from './composition';
import { must, segment } from './fixtures';

/** Every block that is built on the segments; `block` picks one. */
@Component({
  imports: [...CckDateFieldImports, ...CckTimeFieldImports, ...CckDatePickerImports, ...CckTimePickerImports],
  template: `
    @switch (block()) {
      @case ('date-field') {
        <cck-date-field
          aria-label="x"
          locale="en-US"
          [(value)]="value"
          [disabled]="disabled()"
          [readonly]="readonly()"
          (valueChangeDetails)="report($event)"
        />
      }
      @case ('time-field') {
        <cck-time-field
          aria-label="x"
          locale="en-US"
          [granularity]="granularity()"
          [(value)]="value"
          (valueChangeDetails)="report($event)"
        />
      }
      @case ('date-picker') {
        <cck-date-picker aria-label="x" locale="en-US" [(value)]="value" (valueChangeDetails)="report($event)" />
      }
      @case ('date-range-picker') {
        <cck-date-range-picker aria-label="x" locale="en-US" [(value)]="range" (valueChangeDetails)="report($event)" />
      }
      @case ('time-picker') {
        <cck-time-picker aria-label="x" locale="en-US" [(value)]="value" (valueChangeDetails)="report($event)" />
      }
    }
    <button type="button">after</button>
  `,
})
class Host {
  readonly block = signal('date-field');
  readonly granularity = signal<'minute' | 'second'>('minute');
  readonly value = signal<Date | null>(new Date(2026, 11, 4, 9, 30));
  readonly range = signal({ start: new Date(2026, 11, 4), end: new Date(2026, 11, 9) });
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly changes: { readonly reason: string; readonly event: Event | null }[] = [];

  report(details: { readonly reason: string; readonly event: Event | null }): void {
    this.changes.push(details);
  }
}

async function setup(
  unit = 'day',
  block = 'date-field',
  { granularity = 'minute' }: { granularity?: 'minute' | 'second' } = {},
) {
  const { fixture } = await render(Host);
  const host = fixture.componentInstance;
  host.block.set(block);
  host.granularity.set(granularity);
  await fixture.whenStable();
  const element = segment(unit);
  element.focus();
  await fixture.whenStable();
  /** Lets the timer of the composed text and the next render run. */
  const settle = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 5));
    await fixture.whenStable();
  };
  return { host, fixture, element, own: element.firstChild, input: new Composition(element), settle };
}

const focusedUnit = (): string | undefined => (document.activeElement as HTMLElement).dataset.type;

describe('composed text in a Date field', () => {
  it('compose one digit', async () => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6');
    expect(element.textContent).toBe('46');
    input.end('6');
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('4');
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('6');
    expect(host.value()).toEqual(new Date(2026, 11, 6, 9, 30));
    expect(host.changes.map(({ reason }) => reason)).toEqual(['user']);
    expect(must(must(host.changes[0]).event).type).toBe('compositionend');
    expect(focusedUnit()).toBe('year');
  });

  it('"12"', async () => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('1');
    input.step('12', () => {
      (element.firstChild as Text).data = '412';
    });
    input.end('12');
    expect(element.textContent).toBe('4');
    await settle();
    expect(element.textContent).toBe('12');
    expect(host.value()?.getDate()).toBe(12);
    expect(host.changes).toHaveLength(1);
    expect(focusedUnit()).toBe('year');
  });

  it('"12" and a digit for the next unit', async () => {
    const { host, input, settle } = await setup('month');
    input.start();
    input.step('117');
    input.end('117');
    await settle();
    expect(host.value()).toEqual(new Date(2026, 10, 7, 9, 30));
    expect(host.changes).toHaveLength(1);
    expect(focusedUnit()).toBe('year');
  });

  it.each(['６', '٦'])('full-width digit, or one of another script: %s', async (digit) => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step(digit);
    input.end(digit);
    await settle();
    expect(element.textContent).toBe('6');
    expect(host.value()?.getDate()).toBe(6);
  });

  it('Android insertCompositionText', async () => {
    const { host, element, own, input, settle } = await setup();
    input.before('insertCompositionText', '6', false);
    input.write('6');
    input.after('insertCompositionText', '6', false);
    expect(element.textContent).toBe('4');
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('6');
    expect(host.changes).toHaveLength(1);
  });

  it('WebKit order', async () => {
    const { host, element, input, settle } = await setup();
    const text = element.firstChild as Text;
    input.start();
    input.step('6');
    input.before('deleteCompositionText', null);
    text.data = '4';
    input.after('deleteCompositionText', null);
    input.before('insertFromComposition', '6');
    text.data = '46';
    input.after('insertFromComposition', '6');
    input.end('6');
    expect(element.textContent).toBe('4');
    const key = new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true });
    element.dispatchEvent(key);
    await settle();
    expect(element.textContent).toBe('6');
    expect(host.changes).toHaveLength(1);
  });

  it('Firefox order (input after compositionend)', async () => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6');
    input.before('insertCompositionText', '6');
    element.replaceChildren('46');
    input.end('6');
    input.after('insertCompositionText', '6', false);
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('4');
    await settle();
    expect(element.textContent).toBe('6');
    expect(host.changes).toHaveLength(1);
  });

  it.each(['insertText', 'insertFromComposition'])(
    'insertText after compositionend enters nothing twice: %s',
    async (type) => {
      const { host, element, input, settle } = await setup();
      input.start();
      input.step('1');
      input.end('1');
      expect(input.before(type, '1', false)).toBe(false);
      await settle();
      expect(element.textContent).toBe('1');
      expect(host.value()?.getDate()).toBe(1);
      expect(host.changes).toHaveLength(1);
    },
  );

  it('cancelled composition', async () => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6');
    input.step('', () => {
      element.replaceChildren(document.createElement('br'));
    });
    input.end('');
    expect([...element.childNodes]).toEqual([own]);
    await settle();
    expect(element.textContent).toBe('4');
    expect(host.changes).toEqual([]);
    expect(focusedUnit()).toBe('day');
  });

  it.each(['before', 'after'])('focus leaves during it: the composition ends %s the blur', async (order) => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('6');
    if (order === 'before') input.end('6');
    screen.getByText('after').focus();
    if (order === 'after') input.end('6');
    expect(element.textContent).toBe('4');
    await settle();
    expect(element.textContent).toBe('4');
    expect(host.changes).toEqual([]);
    expect(document.activeElement).toBe(screen.getByText('after'));
  });

  it.each(['disabled', 'readonly'] as const)('%s during it', async (state) => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('6');
    host[state].set(true);
    await settle();
    input.end('6');
    await settle();
    expect(element.textContent).toBe('4');
    expect(host.changes).toEqual([]);
  });

  it.each([
    ['rendered before the end', true],
    ['rendered after the end', false],
  ])('a value from the parent during it, %s', async (_, isRendered) => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6');
    host.value.set(new Date(2026, 11, 20));
    if (isRendered) {
      await settle();
      input.step('6');
    }
    input.end('');
    if (isRendered) expect(element.textContent).toBe('20');
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('20');
    expect(host.changes).toEqual([]);
  });

  it('the browser replaced the text node and the next render still shows the right text once', async () => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6', () => {
      element.replaceChildren('46', document.createElement('br'));
    });
    input.end('6');
    expect([...element.childNodes]).toEqual([own]);
    await settle();
    expect(element.textContent).toBe('6');
    host.value.set(new Date(2026, 11, 25));
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('25');
  });

  it('a render between the write of the browser and the end still shows the right text once', async () => {
    const { host, element, own, input, settle } = await setup();
    input.start();
    input.step('6', () => {
      element.replaceChildren('46', document.createElement('br'));
    });
    host.value.set(new Date(2026, 11, 25));
    await settle();
    input.end('');
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('25');
    host.value.set(new Date(2026, 11, 7));
    await settle();
    expect(element.textContent).toBe('7');
  });

  it.each([
    ['before compositionend', false],
    ['right after compositionend', true],
  ])('the segment is removed during it, %s', async (_, isEnded) => {
    const { host, fixture, input, settle } = await setup();
    input.start();
    input.step('6');
    if (isEnded) input.end('6');
    host.block.set('none');
    fixture.detectChanges();
    if (!isEnded) input.end('6');
    await settle();
    expect(host.changes).toEqual([]);
    expect(document.querySelector('cck-date-field')).toBeNull();
  });

  it('typing normally after it', async () => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('1');
    input.end('1');
    await settle();
    await userEvent.keyboard('5');
    await settle();
    expect(element.textContent).toBe('15');
    await userEvent.keyboard('2027');
    await settle();
    expect(host.value()).toEqual(new Date(2027, 11, 15, 9, 30));
  });

  it('Backspace during it changes only the composed text', async () => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('12');
    input.before('deleteContentBackward', null);
    (element.firstChild as Text).data = '41';
    input.after('deleteContentBackward', null);
    input.end('1');
    await settle();
    expect(element.textContent).toBe('1');
    expect(host.changes).toHaveLength(1);
  });

  it('a delete without a key empties the segment', async () => {
    const { element, input, settle } = await setup();
    expect(input.before('deleteContentBackward', null, false)).toBe(false);
    await settle();
    expect(element.textContent).toBe('dd');
  });

  it('a key during it does not act', async () => {
    const { host, element, input, settle } = await setup();
    input.start();
    input.step('6');
    for (const key of ['Backspace', 'ArrowUp', 'ArrowRight', 'Enter']) {
      const press = new KeyboardEvent('keydown', { key, isComposing: true, bubbles: true, cancelable: true });
      expect(element.dispatchEvent(press)).toBe(true);
    }
    input.end('');
    await settle();
    expect(element.textContent).toBe('4');
    expect(host.changes).toEqual([]);
    expect(focusedUnit()).toBe('day');
  });

  it('reports the change inside the zone of Angular', async () => {
    const { host, input, settle } = await setup();
    let depth = 0;
    const depths: number[] = [];
    vi.spyOn(TestBed.inject(NgZone), 'run').mockImplementation((fn) => {
      depth += 1;
      try {
        return fn();
      } finally {
        depth -= 1;
      }
    });
    vi.spyOn(host, 'report').mockImplementation(() => depths.push(depth));
    input.start();
    input.step('1');
    input.end('1');
    await settle();
    await userEvent.keyboard('5{Backspace}');
    expect(depths[0]).toBe(1);
    vi.restoreAllMocks();
  });
});

describe('composed text in the other fields', () => {
  it.each(['PM', 'ｐ'])('day period: %s', async (typed) => {
    const { host, element, input, settle } = await setup('dayPeriod', 'time-field');
    input.start();
    input.step(typed);
    expect(element.textContent).toBe(`AM${typed}`);
    input.end(typed);
    expect(element.textContent).toBe('AM');
    await settle();
    expect(element.textContent).toBe('PM');
    expect(host.value()?.getHours()).toBe(21);
    expect(host.changes).toHaveLength(1);
  });

  it('day period while the composition stays open', async () => {
    const { host, element, input, settle } = await setup('dayPeriod', 'time-field');
    input.start();
    input.step('p');
    await settle();
    expect(element.textContent).toBe('PM');
    expect(host.value()?.getHours()).toBe(21);
    input.step('pm');
    await settle();
    expect(element.textContent).toBe('PM');
    screen.getByText('after').focus();
    input.end('pm');
    await settle();
    expect(element.textContent).toBe('PM');
    expect(host.changes).toHaveLength(1);
  });

  it('a Time field that loses the segment during it', async () => {
    const { host, input, settle } = await setup('second', 'time-field', { granularity: 'second' });
    input.start();
    input.step('5');
    host.granularity.set('minute');
    await settle();
    input.end('5');
    await settle();
    expect(document.querySelector('[data-type="second"]')).toBeNull();
    expect(host.changes).toEqual([]);
  });

  it.each([
    ['Time field', 'time-field', 'hour', '9', 'minute'],
    ['Date picker', 'date-picker', 'day', '4', 'year'],
    ['Date range picker', 'date-range-picker', 'day', '4', 'year'],
    ['Time picker', 'time-picker', 'hour', '9', 'minute'],
  ])('compose one digit: %s', async (_, block, unit, before, next) => {
    const { host, element, own, input, settle } = await setup(unit, block);
    input.start();
    input.step('6');
    input.end('6');
    expect(element.textContent).toBe(before);
    await settle();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('6');
    expect(host.changes).toHaveLength(1);
    expect(focusedUnit()).toBe(next);
  });

  it.each([
    ['date-picker', { isComposing: true }],
    ['time-picker', { isComposing: true }],
    ['date-picker', { keyCode: 229 }],
    ['time-picker', { keyCode: 229 }],
  ])('a key of the input method does not open the popup: %s %o', async (block, facts) => {
    const { element, input, settle } = await setup(block === 'date-picker' ? 'day' : 'hour', block);
    input.start();
    input.step('6');
    const init = { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true, ...facts };
    expect(element.dispatchEvent(new KeyboardEvent('keydown', init))).toBe(true);
    await settle();
    expect(must(document.querySelector('button[aria-expanded]')).getAttribute('aria-expanded')).toBe('false');
    input.end('');
  });
});
