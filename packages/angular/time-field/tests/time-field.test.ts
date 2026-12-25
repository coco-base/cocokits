import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { must, segment, texts } from './fixtures';
import { describe, expect, it, vi } from 'vitest';
import { CckTimeFieldImports, type TimeFieldChangeDetails } from '../index';

const imports = [...CckTimeFieldImports];
const root = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-time-field'));

describe('Time field segments', () => {
  it('shows hour, minute and a day period in en-US, and no day period in de-DE', async () => {
    const { container } = await render(`<cck-time-field aria-label="Start" locale="en-US" />`, { imports });
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root(container));
    expect(screen.getAllByRole('spinbutton').map((s) => s.dataset.type)).toEqual(['hour', 'minute', 'dayPeriod']);
    expect(texts(root(container))).toEqual(['––', ':', '––', ' ', 'AM']);
  });

  it('shows no day period in de-DE', async () => {
    const { container } = await render(`<cck-time-field aria-label="Start" locale="de-DE" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 11, 5, 9, 5) },
    });
    expect(texts(root(container))).toEqual(['09', ':', '05']);
  });

  it('adds seconds with granularity and a day period with hourCycle', async () => {
    const { container } = await render(
      `<cck-time-field aria-label="Lap" locale="de-DE" granularity="second" [hourCycle]="12" [value]="v" />`,
      { imports, componentProperties: { v: new Date(2026, 11, 5, 14, 5, 9) } },
    );
    expect(Array.from(root(container).children).map((child) => (child as HTMLElement).dataset.type)).toEqual([
      'hour',
      'literal',
      'minute',
      'literal',
      'second',
      'literal',
      'dayPeriod',
    ]);
    expect(segment('hour').getAttribute('aria-valuetext')).toBe('2 PM');
    expect(segment('dayPeriod').getAttribute('aria-valuenow')).toBe('1');
    expect(segment('dayPeriod').getAttribute('aria-valuemin')).toBe('0');
    expect(segment('dayPeriod').getAttribute('aria-valuemax')).toBe('1');
    expect(segment('dayPeriod').hasAttribute('inputmode')).toBe(false);
  });

  it('shows hours only with granularity hour', async () => {
    await render(`<cck-time-field aria-label="Hour" locale="de-DE" granularity="hour" />`, { imports });
    expect(screen.getAllByRole('spinbutton')).toHaveLength(1);
  });
});

describe('Time field editing', () => {
  const base = `<cck-time-field aria-label="Start" locale="en-US" [value]="value" (valueChangeDetails)="onChange($event)" />`;
  const setup = async (template: string, value: Date | null = null) => {
    const onChange = vi.fn<(details: TimeFieldChangeDetails) => void>();
    const rendered = await render(template, { imports, componentProperties: { value, onChange } });
    return { ...rendered, onChange };
  };

  it('leaves the value on ArrowUp and Backspace in a read-only form field', async () => {
    const onChange = vi.fn<(details: TimeFieldChangeDetails) => void>();
    await render(`<cck-form-field readonly>${base}</cck-form-field>`, {
      imports: [...imports, ...CckFormFieldImports],
      componentProperties: { value: new Date(2026, 11, 5, 14, 35), onChange },
    });
    segment('minute').focus();
    await userEvent.keyboard('{ArrowUp}{Backspace}{Backspace}');
    expect(segment('minute').textContent).toBe('35');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the date and the hidden seconds when the time changes', async () => {
    const { onChange } = await setup(base, new Date(2026, 11, 5, 14, 35, 20, 123));
    segment('minute').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(must(onChange.mock.calls[0]?.[0]).value).toEqual(new Date(2026, 11, 5, 14, 36, 20, 123));
  });

  it('sets AM on the first hour and builds today from null', async () => {
    const { onChange } = await setup(base);
    await userEvent.click(segment('hour'));
    await userEvent.keyboard('9');
    expect(segment('dayPeriod').textContent).toBe('AM');
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('30');
    await userEvent.keyboard('p');
    const last = must(onChange.mock.calls.at(-1)?.[0]);
    const today = new Date();
    expect(last.reason).toBe('user');
    expect(last.value?.getHours()).toBe(21);
    expect(last.value?.getMinutes()).toBe(30);
    expect(last.value?.toDateString()).toBe(today.toDateString());
  });

  it('toggles the day period with the arrows and updates the hour text', async () => {
    await setup(base, new Date(2026, 11, 5, 14, 35));
    expect(segment('hour').getAttribute('aria-valuetext')).toBe('2 PM');
    segment('dayPeriod').focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(segment('dayPeriod').textContent).toBe('AM');
    expect(segment('hour').getAttribute('aria-valuetext')).toBe('2 AM');
  });

  it('accepts HH:mm limits and marks an early time invalid after touch', async () => {
    const { container } = await setup(
      `<cck-time-field aria-label="Start" locale="de-DE" min="09:00" max="17:00" [value]="value" />`,
      new Date(2026, 11, 5, 8, 30),
    );
    segment('hour').focus();
    await userEvent.tab({ shift: true });
    await waitFor(() => {
      expect(root(container).hasAttribute('data-invalid')).toBe(true);
    });
  });

  it('sends HH:mm under the name', async () => {
    const { container } = await render(
      `<form><cck-time-field aria-label="Start" locale="en-US" name="at" [value]="value" /></form>`,
      { imports, componentProperties: { value: new Date(2026, 11, 5, 14, 35) } },
    );
    expect(new FormData(must(container.querySelector('form'))).get('at')).toBe('14:35');
  });

  it('sends HH:mm:ss with seconds', async () => {
    const { container } = await render(
      `<form><cck-time-field aria-label="Lap" locale="en-US" granularity="second" name="at" [value]="value" /></form>`,
      { imports, componentProperties: { value: new Date(2026, 11, 5, 14, 35, 9) } },
    );
    expect(new FormData(must(container.querySelector('form'))).get('at')).toBe('14:35:09');
  });
});
