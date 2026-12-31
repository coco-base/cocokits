// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider, type ConfigProviderProps } from '@cocokits/react-core';
import { DatePicker, DateRangePicker, type DatePickerContentProps } from '../index';
import { stubLayout } from '../../internal/tests/stub-layout';
import { content, dayButton, frames, must, Picker, root, segment, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker typed blocked date', () => {
  it('makes the control invalid', async () => {
    const user = userEvent.setup();
    const isEighth = (date: Date): boolean => date.getDate() === 8;
    render(<Picker defaultValue="2026-12-05" isDateUnavailable={isEighth} touched />);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    await user.click(segment('day'));
    await user.keyboard('8');
    expect(root().hasAttribute('data-invalid')).toBe(true);
  });
});

describe('DatePicker event of a pick', () => {
  const setup = async (): Promise<{
    readonly user: ReturnType<typeof userEvent.setup>;
    readonly events: (Event | null)[];
  }> => {
    const user = userEvent.setup();
    const events: (Event | null)[] = [];
    render(<Picker defaultValue="2026-12-05" onValueChange={(_, { event }) => events.push(event)} />);
    await user.click(trigger());
    await frames();
    return { user, events };
  };

  it('a click on a day reports the click event once', async () => {
    const { user, events } = await setup();
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(events.map((event) => event?.type)).toEqual(['click']);
  });

  it('Enter on the focused day reports the event behind it once', async () => {
    const { user, events } = await setup();
    const button = dayButton('2026-12-06');
    await user.keyboard('{ArrowRight}{Enter}');
    await frames();
    // The browser turns the key into a click of the day button.
    expect(events.map((event) => event?.type)).toEqual(['click']);
    expect(events[0]?.target).toBe(button);
  });
});

const pickers = [
  { name: 'DatePicker', parts: DatePicker },
  { name: 'DateRangePicker', parts: DateRangePicker },
];

describe.each(pickers)('$name side of the popup', ({ parts: { Root, Field, Trigger, Content } }) => {
  const open = async (
    popover: NonNullable<ConfigProviderProps['popover']>,
    own: DatePickerContentProps = {},
  ): Promise<HTMLElement> => {
    render(
      <ConfigProvider popover={popover}>
        <Root aria-label="Visit" locale="en-US">
          <Field />
          <Trigger />
          <Content {...own} />
        </Root>
      </ConfigProvider>,
    );
    await userEvent.setup().click(trigger());
    await frames();
    return must(content());
  };

  it.each<{
    readonly name: string;
    readonly popover: NonNullable<ConfigProviderProps['popover']>;
    readonly own?: DatePickerContentProps;
    readonly side: string;
  }>([
    { name: 'the app-wide popover config moves it', popover: { side: 'top' }, side: 'top' },
    { name: 'the side of Content wins', popover: { side: 'top' }, own: { side: 'right' }, side: 'right' },
    { name: 'without both it is bottom', popover: {}, side: 'bottom' },
    { name: 'a config align does not move it from start', popover: { align: 'end' }, side: 'bottom' },
  ])('$name', async ({ popover, own, side }) => {
    stubLayout(root);
    const popup = await open(popover, own);
    expect(popup.dataset.side).toBe(side);
    expect(popup.dataset.align).toBe('start');
  });
});

describe.each(pickers)('$name refuses to close', ({ parts: { Root, Field, Trigger, Content } }) => {
  const dismissals = [
    { on: 'Escape', dismiss: (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}') },
    {
      on: 'a press outside',
      dismiss: (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByText('Outside')),
    },
  ];
  const prevent = (event: Event): void => {
    event.preventDefault();
  };
  const ui = (props: object, own: DatePickerContentProps = {}): ReactElement => (
    <>
      <Root aria-label="Visit" locale="en-US" {...props}>
        <Field />
        <Trigger />
        <Content {...own} />
      </Root>
      <p>Outside</p>
    </>
  );

  it.each(dismissals)('on $on with cancel()', async ({ dismiss }) => {
    const user = userEvent.setup();
    const asked = vi.fn((_: boolean, details: { cancel: () => void }) => {
      details.cancel();
    });
    render(ui({ defaultOpen: true, onOpenChange: asked }));
    await frames();
    await dismiss(user);
    await frames();
    expect(content()).not.toBeNull();
    expect(asked).toHaveBeenCalledOnce();
  });

  it.each(dismissals)('on $on with a prevented handler of Content, without an open change', async ({ dismiss }) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(ui({ defaultOpen: true, onOpenChange }, { onEscapeKeyDown: prevent, onPointerDownOutside: prevent }));
    await frames();
    await dismiss(user);
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});
