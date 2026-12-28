import { Component, signal } from '@angular/core';
import { render, screen, waitFor, type RenderResult } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { expect } from 'vitest';
import { CckTimePickerImports, type TimePickerOptionSelectedDetails, type TimePickerChangeDetails } from '../index';
import { trigger } from './fixtures';

type OptionConfig = (o: { value: Date; label: string }) => { disabled?: boolean };

/** One picker with every state a case sets, and a Button outside it. */
@Component({
  imports: [...CckTimePickerImports],
  template: `<cck-time-picker
      aria-label="Start"
      locale="en-US"
      [(value)]="value"
      [(opened)]="opened"
      [min]="min()"
      [max]="max()"
      [interval]="interval()"
      [granularity]="granularity()"
      [optionConfig]="optionConfig()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      (openedChange)="opens.push($event)"
      (valueChangeDetails)="changes.push($event)"
      (optionSelected)="chosen.push($event)"
    /><button type="button">Outside</button>`,
})
export class PickerHost {
  readonly value = signal<Date | null>(null);
  readonly opened = signal(false);
  readonly min = signal<string | undefined>('09:00');
  readonly max = signal<string | undefined>('11:00');
  readonly interval = signal<number | string>('30m');
  readonly granularity = signal<'hour' | 'minute' | 'second' | undefined>(undefined);
  readonly optionConfig = signal<OptionConfig | undefined>(undefined);
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly opens: boolean[] = [];
  readonly changes: TimePickerChangeDetails[] = [];
  readonly chosen: TimePickerOptionSelectedDetails[] = [];
}

export interface Picker {
  readonly host: PickerHost;
  readonly fixture: RenderResult<PickerHost>['fixture'];
  readonly user: UserEvent;
}

/** Renders {@link PickerHost}; `set` runs before the first stable state is awaited. */
export async function renderPicker(set?: (host: PickerHost) => void): Promise<Picker> {
  const { fixture } = await render(PickerHost);
  const host = fixture.componentInstance;
  set?.(host);
  await fixture.whenStable();
  return { host, fixture, user: userEvent.setup() };
}

export const outside = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Outside' });

export const listShown = async (): Promise<HTMLElement> => screen.findByRole('listbox');

export const listGone = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });
};

/** Focuses the trigger and opens the list with ArrowDown. */
export async function openFromTrigger({ user }: Picker): Promise<HTMLElement> {
  trigger().focus();
  await user.keyboard('{ArrowDown}');
  return listShown();
}

/** The text of the selected option, `undefined` when none is. */
export const selectedText = (): string | undefined =>
  screen.queryAllByRole('option', { selected: true })[0]?.textContent.trim();

/** A value on 5 Dec 2026. */
export const at = (hours: number, minutes: number, seconds = 0, ms = 0): Date =>
  new Date(2026, 11, 5, hours, minutes, seconds, ms);

/** A value as `d H:m:s.ms`, or `null`, so a case states every part it expects. */
export const parts = (date: Date | null): string | null => {
  if (date === null) return null;
  const time = [date.getHours(), date.getMinutes(), date.getSeconds()].join(':');
  return [String(date.getDate()), `${time}.${String(date.getMilliseconds())}`].join(' ');
};
