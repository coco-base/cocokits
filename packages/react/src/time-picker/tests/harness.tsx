import { act, screen, waitFor } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { render } from '@testing-library/react';
import { useState, type ReactElement, type ReactNode } from 'react';
import { expect } from 'vitest';
import type { TimePickerChangeDetails, TimePickerRootProps } from '../index';
import { Picker, must, trigger } from './fixtures';

/** A time of day on 5 Dec 2026. */
export const at = (hours: number, minutes: number, seconds = 0): Date => new Date(2026, 11, 5, hours, minutes, seconds);
/** The day, the time and the milliseconds of a value. */
export const parts = (date: Date | null): string | null =>
  date === null
    ? null
    : `${String(date.getDate())} ${String(date.getHours())}:${String(date.getMinutes())}:${String(date.getSeconds())}.${String(date.getMilliseconds())}`;

export const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
export const selectedText = (): string | undefined =>
  screen.queryByRole('option', { selected: true })?.textContent.trim();

/** What a rendered picker reported, and the setters of its host. */
export interface Host {
  readonly user: UserEvent;
  readonly values: (Date | null)[];
  readonly reasons: string[];
  readonly opens: boolean[];
  value: () => Date | null;
  opened: () => boolean;
  setValue: (value: Date | null) => void;
  setOpened: (open: boolean) => void;
  setProps: (props: Partial<TimePickerRootProps>) => void;
}

interface HostOptions {
  readonly value?: Date | null;
  readonly props?: Partial<TimePickerRootProps>;
  readonly wrap?: (picker: ReactNode) => ReactElement;
}

/** Renders a controlled picker, 9:00 to 11:00 every 30 minutes, before a button that is outside it. */
export function renderPicker({ value: start = null, props = {}, wrap }: HostOptions = {}): Host {
  const values: (Date | null)[] = [];
  const reasons: string[] = [];
  const opens: boolean[] = [];
  const state = { value: start, open: false };
  let set: {
    value: (value: Date | null) => void;
    open: (open: boolean) => void;
    props: (props: Partial<TimePickerRootProps>) => void;
  };

  function Controlled(): ReactElement {
    const [value, setValue] = useState<Date | null>(start);
    const [open, setOpen] = useState(false);
    const [extra, setExtra] = useState(props);
    state.value = value;
    state.open = open;
    set = { value: setValue, open: setOpen, props: setExtra };
    const picker = (
      <Picker
        min="09:00"
        max="11:00"
        interval="30m"
        value={value}
        onValueChange={(next: Date | null, details: TimePickerChangeDetails) => {
          setValue(next);
          values.push(next);
          reasons.push(details.reason);
        }}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          opens.push(next);
        }}
        {...extra}
      />
    );
    return (
      <>
        {wrap ? wrap(picker) : picker}
        <button type="button">Outside</button>
      </>
    );
  }

  const user = userEvent.setup();
  render(<Controlled />);
  return {
    user,
    values,
    reasons,
    opens,
    value: () => state.value,
    opened: () => state.open,
    setValue: (value) => {
      act(() => {
        set.value(value);
      });
    },
    setOpened: (open) => {
      act(() => {
        set.open(open);
      });
    },
    setProps: (next) => {
      act(() => {
        set.props(next);
      });
    },
  };
}

export const listShown = async (): Promise<HTMLElement> => screen.findByRole('listbox');
export const listGone = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });
};
export const openFromTrigger = async ({ user }: Host): Promise<HTMLElement> => {
  await user.click(trigger());
  return listShown();
};
/** The element that has focus. */
export const focused = (): Element => must(document.activeElement);
