// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimePicker, type TimePickerChangeDetails, type TimePickerElement, type TimePickerRootProps } from '../index';
import { Picker, activeText, must, optionTexts, root, segment, stubTopLayer, trigger, types } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface Log {
  readonly values: (Date | null)[];
  readonly reasons: string[];
  readonly opens: boolean[];
}

/** A controlled picker that logs what it is told, beside a button that is outside it. */
function Controlled(props: Partial<TimePickerRootProps> & { readonly log?: Log }): ReactElement {
  const { log, ...rest } = props;
  const [value, setValue] = useState<Date | null>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Picker
        min="09:00"
        max="11:00"
        interval="30m"
        value={value}
        onValueChange={(next: Date | null, details: TimePickerChangeDetails) => {
          setValue(next);
          log?.values.push(next);
          log?.reasons.push(details.reason);
        }}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          log?.opens.push(next);
        }}
        {...rest}
      />
      <button id="outside" type="button">
        Outside
      </button>
    </>
  );
}

const newLog = (): Log => ({ values: [], reasons: [], opens: [] });
const outside = (): HTMLElement => must(document.getElementById('outside'));
const gone = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });
};

describe('TimePicker anatomy', () => {
  it('renders the group, the field with direct segments and a combobox trigger', () => {
    render(<Picker />);
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root());
    const field = must(root().querySelector('.cck-time-picker__field'));
    const segments = [...root().querySelectorAll('.cck-time-picker__segment')];
    expect(segments.length).toBeGreaterThan(0);
    expect(segments.every((element) => element.parentElement === field)).toBe(true);
    expect(root().getAttribute('data-state')).toBe('closed');
    expect(trigger().getAttribute('aria-label')).toBe('Choose time, Start');
    expect(trigger().getAttribute('role')).toBe('combobox');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    expect(trigger().querySelector('.cck-time-picker__trigger-icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lists a generated range in the overlay layer and names the list from the root', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(trigger());
    const list = await screen.findByRole('listbox', { name: 'Start' });
    expect(root().contains(list)).toBe(false);
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM', '10:30 AM', '11:00 AM']);
    expect(root().getAttribute('data-state')).toBe('open');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(list.id);
    expect(activeText()).toBe('9:00 AM');
    expect(list.getAttribute('data-state')).toBe('open');
  });

  it('draws the layout from the parts when they are written', async () => {
    const user = userEvent.setup();
    render(
      <TimePicker.Root aria-label="Start" locale="de-DE" interval="1h" min="09:00" max="10:00">
        <TimePicker.Field />
        <TimePicker.Trigger>
          <TimePicker.TriggerIcon>
            <b data-testid="mine" />
          </TimePicker.TriggerIcon>
        </TimePicker.Trigger>
        <TimePicker.Content />
      </TimePicker.Root>,
    );
    expect(screen.getByTestId('mine')).toBeTruthy();
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['09:00', '10:00']);
    expect(types()).toEqual(['hour', 'minute']);
  });

  it('shows the generated labels in the locale of the segments', async () => {
    const user = userEvent.setup();
    render(<Picker locale="fa-IR" min="09:00" max="09:30" interval="30m" />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts().every((text) => /[۰-۹]/.test(text))).toBe(true);
    expect(types()).toContain('hour');
  });

  it('lists the given options in their order and refuses to open an empty list', async () => {
    const user = userEvent.setup();
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { rerender } = render(
      <Picker
        options={[
          { value: '14:00', label: 'Afternoon' },
          { value: new Date(2026, 0, 1, 9, 0), label: 'Morning' },
        ]}
      />,
    );
    await user.click(trigger());
    await screen.findByRole('listbox');
    expect(optionTexts()).toEqual(['Afternoon', 'Morning']);
    await user.keyboard('{Escape}');
    await gone();
    rerender(<Picker options={[]} />);
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(error).toHaveBeenCalledWith(expect.stringContaining('CocoKits:'));
  });
});

describe('TimePicker choice', () => {
  it('builds today from null and reports the reason option', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30 AM' }));
    const value = must(log.values[0]);
    expect([value.getHours(), value.getMinutes(), value.getSeconds()]).toEqual([9, 30, 0]);
    expect(value.toDateString()).toBe(new Date().toDateString());
    expect(log.reasons).toEqual(['option']);
    expect(log.opens).toEqual([true, false]);
    await gone();
    expect(root().hasAttribute('data-dirty')).toBe(true);
    expect(segment('hour').textContent).toBe('9');
    expect(document.activeElement).toBe(trigger());
  });

  it('keeps the date and the seconds, and the focus where it was', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Picker defaultValue={new Date(2026, 11, 5, 14, 35, 20)} onValueChange={(v) => log.values.push(v)} />);
    segment('hour').focus();
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30 AM' }));
    expect(log.values).toEqual([new Date(2026, 11, 5, 9, 30, 20)]);
  });

  it('writes the seconds of an option at second granularity', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(
      <Picker
        granularity="second"
        interval="30m"
        defaultValue={new Date(2026, 11, 5, 14, 35, 20)}
        onValueChange={(v) => log.values.push(v)}
      />,
    );
    await user.click(trigger());
    await user.click(await screen.findByRole('option', { name: '9:30:00 AM' }));
    expect(log.values).toEqual([new Date(2026, 11, 5, 9, 30, 0)]);
  });

  it('reports no change for the selected time and still closes', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<Picker defaultValue={new Date(2026, 11, 5, 9, 30, 45)} onValueChange={onValueChange} />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    const selected = screen.getByRole('option', { selected: true });
    expect(selected.textContent.trim()).toBe('9:30 AM');
    await user.click(selected);
    expect(onValueChange).not.toHaveBeenCalled();
    await gone();
  });

  it('moves the selected option with a typed time and leaves the list open', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('hour'));
    await user.keyboard('0930');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getByRole('option', { selected: true }).textContent.trim()).toBe('9:30 AM');
  });

  it('moves focus from a typed hour to the minute although the segments sit in the field part', async () => {
    const user = userEvent.setup();
    render(<Picker />);
    await user.click(segment('hour'));
    await user.keyboard('09');
    expect(document.activeElement).toBe(segment('minute'));
  });

  it('closes on a press outside, keeps the value and leaves focus where the press lands', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(segment('hour'));
    expect(screen.getByRole('listbox')).toBeTruthy();
    await user.click(outside());
    await gone();
    expect(log.values).toEqual([]);
    expect(document.activeElement).toBe(outside());
  });

  it('closes when a press lands on the trigger again', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.click(trigger());
    await gone();
  });
});

describe('TimePicker keyboard', () => {
  it('opens on Alt+ArrowDown on a segment, moves focus to the trigger and keeps the unit', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    segment('hour').focus();
    await user.keyboard('9');
    segment('hour').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(trigger());
    expect(segment('hour').textContent).toBe('9');
  });

  it('walks the list with the arrows and chooses with Enter', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
    await user.keyboard('{End}');
    expect(activeText()).toBe('11:00 AM');
    await user.keyboard('{Home}');
    expect(activeText()).toBe('9:00 AM');
    await user.keyboard('{End}{Enter}');
    expect(must(log.values[0]).getHours()).toBe(11);
    expect(document.activeElement).toBe(trigger());
    await gone();
  });

  it('opens on the last option with End and on the first with ArrowUp', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    trigger().focus();
    await user.keyboard('{End}');
    await screen.findByRole('listbox');
    expect(activeText()).toBe('11:00 AM');
    await user.keyboard('{Escape}');
    await gone();
    await user.keyboard('{ArrowUp}');
    await screen.findByRole('listbox');
    expect(activeText()).toBe('9:00 AM');
  });

  it('closes on Escape from the trigger and from a segment, and focus stays', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await gone();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{ArrowUp}');
    await screen.findByRole('listbox');
    segment('hour').focus();
    await user.keyboard('{Escape}');
    await gone();
    expect(document.activeElement).toBe(segment('hour'));
    expect(log.opens).toEqual([true, false, true, false]);
    expect(log.values).toEqual([]);
  });

  it('closes on Tab without choosing', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.tab();
    await gone();
    expect(log.values).toEqual([]);
    expect(document.activeElement).toBe(outside());
  });

  it('chooses with Alt+ArrowUp', async () => {
    const user = userEvent.setup();
    const log = newLog();
    render(<Controlled log={log} />);
    trigger().focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Alt>}{ArrowUp}{/Alt}');
    await gone();
    expect(log.values.map((value) => value?.getMinutes())).toEqual([30]);
  });

  it('skips a disabled option and gives the function a Date on today while the value is empty', async () => {
    const user = userEvent.setup();
    const optionConfig = vi.fn((option: { value: Date; label: string }) => ({
      disabled: option.value.getMinutes() === 30,
    }));
    render(<Controlled optionConfig={optionConfig} />);
    trigger().focus();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    const disabled = screen.getAllByRole('option', { name: /:30/ });
    expect(disabled.every((option) => option.getAttribute('aria-disabled') === 'true')).toBe(true);
    expect(disabled.every((option) => option.hasAttribute('data-disabled'))).toBe(true);
    const day = must(optionConfig.mock.calls[0]?.[0].value);
    const today = new Date();
    expect([day.getFullYear(), day.getMonth(), day.getDate()]).toEqual([
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    ]);
    await user.keyboard('{ArrowDown}');
    expect(activeText()).toBe('10:00 AM');
    await user.click(must(disabled[0]));
    expect(screen.getByRole('listbox')).toBeTruthy();
  });

  it('does nothing on keys while the list is open from code and focus is outside, and a press outside closes', async () => {
    const user = userEvent.setup();
    const log = newLog();
    function Host(): ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button
            id="opener"
            type="button"
            onClick={() => {
              setOpen(true);
            }}
          >
            Open
          </button>
          <Picker open={open} onOpenChange={setOpen} onValueChange={(v) => log.values.push(v)} />
          <button id="outside" type="button">
            Outside
          </button>
        </>
      );
    }
    render(<Host />);
    await user.click(must(document.getElementById('opener')));
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(document.getElementById('opener'));
    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(log.values).toEqual([]);
    await user.click(outside());
    await gone();
  });
});

describe('TimePicker states', () => {
  it('never opens while disabled or read only, and disables the trigger', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Controlled readOnly />);
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').getAttribute('tabindex')).toBe('0');
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
    rerender(<Controlled disabled />);
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').hasAttribute('tabindex')).toBe(false);
    expect(root().hasAttribute('data-disabled')).toBe(true);
  });

  it('closes an open list when the picker turns read only and moves focus to the first segment', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Controlled />);
    await user.click(trigger());
    await screen.findByRole('listbox');
    trigger().focus();
    rerender(<Controlled readOnly />);
    await gone();
    expect(document.activeElement).toBe(spinbuttonsFirst());
  });

  it('opens and closes from code without moving focus, with the highlight on the selected time', async () => {
    const { rerender } = render(<Picker min="09:00" max="11:00" open defaultValue={new Date(2026, 0, 1, 10, 0)} />);
    segment('hour').focus();
    await screen.findByRole('listbox');
    expect(document.activeElement).toBe(segment('hour'));
    expect(activeText()).toBe('10:00 AM');
    rerender(<Picker min="09:00" max="11:00" open={false} defaultValue={new Date(2026, 0, 1, 10, 0)} />);
    await gone();
    expect(document.activeElement).toBe(segment('hour'));
  });

  it('starts open with defaultOpen and never opens a picker that cannot', async () => {
    render(<Picker defaultOpen />);
    await screen.findByRole('listbox');
    cleanup();
    render(<Picker defaultOpen disabled />);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lets a consumer click handler veto the open', async () => {
    const user = userEvent.setup();
    render(
      <TimePicker.Root aria-label="Start" locale="en-US">
        <TimePicker.Field />
        <TimePicker.Trigger
          onClick={(event) => {
            event.preventDefault();
          }}
        />
        <TimePicker.Content />
      </TimePicker.Root>,
    );
    await user.click(trigger());
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('lets the focus method and the ref reach the first segment', () => {
    const ref = createRef<TimePickerElement>();
    render(<Picker ref={ref} />);
    act(() => {
      ref.current?.focus();
    });
    expect(document.activeElement).toBe(spinbuttonsFirst());
  });
});

const spinbuttonsFirst = (): HTMLElement => must(document.querySelector<HTMLElement>('[role="spinbutton"]'));
