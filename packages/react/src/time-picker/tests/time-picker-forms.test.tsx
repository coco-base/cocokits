// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import { TimeFieldConfigProvider } from '../../time-field';
import { TimePicker, TimePickerConfigProvider } from '../index';
import { Picker, hiddenInput, must, optionTexts, root, segment, stubTopLayer, trigger, types } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const open = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(trigger());
  await screen.findByRole('listbox');
};

describe('TimePicker config', () => {
  it('takes the interval and the labels from the instance, the provider, the app and the default', async () => {
    const user = userEvent.setup();
    render(<Picker min="09:00" max="10:00" />);
    expect(trigger().getAttribute('aria-label')).toBe('Choose time, Start');
    await open(user);
    expect(optionTexts()).toHaveLength(3);
    cleanup();

    const tree = (instance: object): ReactElement => (
      <ConfigProvider timePicker={{ interval: '20m', labels: { trigger: 'App' } }} locale="en-US">
        <TimePickerConfigProvider interval="15m" labels={{ trigger: 'Provider' }}>
          <Picker min="09:00" max="10:00" {...instance} />
        </TimePickerConfigProvider>
      </ConfigProvider>
    );
    render(tree({}));
    expect(trigger().getAttribute('aria-label')).toBe('Provider, Start');
    await open(user);
    expect(optionTexts()).toHaveLength(5);
    cleanup();

    render(tree({ interval: 20, labels: { trigger: 'Instance' } }));
    expect(trigger().getAttribute('aria-label')).toBe('Instance, Start');
    await open(user);
    expect(optionTexts()).toHaveLength(4);
  });

  it('falls through an interval that is not set and treats a bare number as minutes', async () => {
    const user = userEvent.setup();
    render(<Picker min="09:00" max="10:00" interval={0} />);
    await open(user);
    expect(optionTexts()).toEqual(['9:00 AM', '9:30 AM', '10:00 AM']);
    cleanup();
    render(<Picker min="09:00" max="10:00" interval="45" />);
    await open(user);
    expect(optionTexts()).toEqual(['9:00 AM', '9:45 AM']);
  });

  it('takes the disabled options from the config and a function replaces the one below', async () => {
    const user = userEvent.setup();
    render(
      <TimePickerConfigProvider optionConfig={() => ({ disabled: true })}>
        <Picker min="09:00" max="10:00" />
      </TimePickerConfigProvider>,
    );
    await open(user);
    expect(screen.getAllByRole('option').every((option) => option.hasAttribute('data-disabled'))).toBe(true);
    cleanup();
    render(
      <TimePickerConfigProvider optionConfig={() => ({ disabled: true })}>
        <Picker min="09:00" max="10:00" optionConfig={() => ({ disabled: false })} />
      </TimePickerConfigProvider>,
    );
    await open(user);
    expect(screen.getAllByRole('option').some((option) => option.hasAttribute('data-disabled'))).toBe(false);
  });

  it('takes the hour cycle, the granularity and the segment texts from the timeField config, list and segments together', async () => {
    const user = userEvent.setup();
    render(
      <TimeFieldConfigProvider hourCycle={24} granularity="second" labels={{ hourPlaceholder: 'hh' }}>
        <Picker min="09:00" max="09:01" interval="30s" />
      </TimeFieldConfigProvider>,
    );
    expect(types()).toEqual(['hour', 'minute', 'second']);
    expect(segment('hour').textContent).toBe('hh');
    await open(user);
    expect(optionTexts()).toEqual(['09:00:00', '09:00:30', '09:01:00']);
  });
});

describe('TimePicker names', () => {
  it('names the trigger and the list by the label ids of the root', async () => {
    const user = userEvent.setup();
    render(
      <>
        <span id="cap">Meeting</span>
        <Picker aria-label={undefined} aria-labelledby="cap" />
      </>,
    );
    expect(trigger().getAttribute('aria-labelledby')).toBe(`${trigger().id} cap`);
    expect(trigger().getAttribute('aria-label')).toBe('Choose time');
    await open(user);
    expect(screen.getByRole('listbox', { name: 'Meeting' })).toBeTruthy();
    expect(trigger().getAttribute('aria-activedescendant')).toBe(screen.getAllByRole('option')[0]?.id);
  });

  it('is a group control of its form field, which names the list', async () => {
    const user = userEvent.setup();
    render(
      <FormField>
        <Label>Start</Label>
        <TimePicker.Root locale="en-US" />
      </FormField>,
    );
    expect(root().getAttribute('aria-labelledby')).toBeTruthy();
    expect(screen.getByRole('group', { name: 'Start' })).toBe(root());
    await open(user);
    expect(screen.getByRole('listbox', { name: 'Start' })).toBeTruthy();
  });

  it.each([
    { name: 'standalone', ui: <Picker />, anchor: () => root(), left: 30, width: 200 },
    {
      name: 'in a FormField',
      ui: (
        <FormField>
          <Label>Start</Label>
          <Picker />
        </FormField>
      ),
      anchor: () => must(root().parentElement),
      left: 10,
      width: 320,
    },
  ])('lines the list up with its box, $name', async ({ ui, anchor, left, width }) => {
    const user = userEvent.setup();
    render(ui);
    const rect = (element: Element): DOMRect => {
      if (element === anchor()) return new DOMRect(left, 40, width, 36);
      if (element === root()) return new DOMRect(left + 20, 40, width - 40, 36);
      return new DOMRect(0, 0, 0, 0);
    };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rect(this);
    });
    await open(user);
    const list = screen.getByRole('listbox');
    await waitFor(() => {
      expect(list.style.left).toBe(`${String(left)}px`);
    });
    expect(list.style.getPropertyValue('--anchor-width')).toBe(`${String(width)}px`);
  });
});

describe('TimePicker forms', () => {
  it('writes the time as text in the hidden input after a choice and after typing', async () => {
    const user = userEvent.setup();
    render(<Picker name="start" min="09:00" max="10:00" />);
    expect(hiddenInput()?.name).toBe('start');
    expect(hiddenInput()?.value).toBe('');
    await open(user);
    await user.click(screen.getByRole('option', { name: '9:30 AM' }));
    expect(hiddenInput()?.value).toBe('09:30');
    await user.click(segment('hour'));
    await user.keyboard('11');
    expect(hiddenInput()?.value).toBe('11:30');
  });

  it('renders the hidden input without a name when none is given, and a seconds text at second granularity', () => {
    render(<Picker granularity="second" defaultValue={new Date(2026, 0, 1, 9, 5, 7)} />);
    expect(hiddenInput()?.hasAttribute('name')).toBe(false);
    expect(hiddenInput()?.value).toBe('09:05:07');
  });

  it('submits through a form, blocks a required empty picker and resets to the mount value', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
      event.preventDefault();
    });
    render(
      <form onSubmit={onSubmit}>
        <Picker name="start" required min="09:00" max="10:00" onValueChange={onValueChange} />
        <button type="submit">Send</button>
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(screen.getByText('Send'));
    expect(onSubmit).not.toHaveBeenCalled();
    await waitFor(() => {
      expect(document.activeElement).toBe(segment('hour'));
    });
    await open(user);
    await user.click(screen.getByRole('option', { name: '10:00 AM' }));
    await user.click(screen.getByText('Send'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const form = must(document.querySelector('form'));
    expect(new FormData(form).get('start')).toBe('10:00');
    fireEvent.reset(form);
    await waitFor(() => {
      expect(onValueChange.mock.calls.at(-1)?.[1]).toMatchObject({ reason: 'form-reset' });
    });
    expect(hiddenInput()?.value).toBe('');
  });

  it('is touched when focus leaves the picker, not when the list closes or focus moves to the trigger', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Picker min="09:00" max="10:00" />
        <button id="outside" type="button">
          Outside
        </button>
      </>,
    );
    await user.click(segment('hour'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(root().hasAttribute('data-focused')).toBe(false);
  });

  it('disables the trigger and the hidden input inside a disabled fieldset', () => {
    render(
      <fieldset disabled>
        <Picker name="start" />
      </fieldset>,
    );
    expect(trigger().disabled).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInput()?.disabled).toBe(true);
  });
});
