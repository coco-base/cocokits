// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { FormField } from '../../form-field';
import {
  TimePicker,
  TimePickerConfigProvider,
  type TimePickerOptionConfig,
  type TimePickerRootProps,
  type TimePickerTriggerProps,
} from '../index';
import { Picker, must, root, segment, stubTopLayer, trigger } from './fixtures';
import { at, focused, openFromTrigger, renderPicker } from './harness';

beforeEach(() => {
  stubTopLayer();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

interface StateRow {
  readonly name: string;
  /** The picker inside the source of the fact; `open` sets the open model from code. */
  readonly ui: (open?: boolean) => ReactElement;
  readonly disabled: boolean;
}

describe('TimePicker disabled and read only', () => {
  it.each<StateRow>([
    { name: 'disabled by its input', ui: (open) => <Picker disabled open={open} />, disabled: true },
    { name: 'read only by its input', ui: (open) => <Picker readOnly open={open} />, disabled: false },
    {
      name: 'disabled by its FormField',
      ui: (open) => (
        <FormField disabled>
          <Picker open={open} />
        </FormField>
      ),
      disabled: true,
    },
    {
      name: 'read only by its FormField',
      ui: (open) => (
        <FormField readOnly>
          <Picker open={open} />
        </FormField>
      ),
      disabled: false,
    },
    {
      name: 'disabled by a fieldset',
      ui: (open) => (
        <fieldset disabled>
          <Picker open={open} />
        </fieldset>
      ),
      disabled: true,
    },
  ])('$name', async ({ ui, disabled }) => {
    const user = userEvent.setup();
    render(ui());
    expect(trigger().disabled).toBe(true);
    expect(segment('hour').hasAttribute('tabindex')).toBe(!disabled);
    expect(document.querySelector<HTMLInputElement>('input[aria-hidden="true"]')?.disabled).toBe(disabled);
    await user.click(trigger());
    // A disabled segment takes no focus, so the key is sent to it directly.
    fireEvent.keyDown(segment('hour'), { key: 'ArrowDown', altKey: true });
    expect(screen.queryByRole('listbox')).toBeNull();
    cleanup();
    render(ui(true));
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});

interface LockRow {
  readonly name: string;
  readonly own: Partial<TimePickerRootProps>;
  readonly field: { readonly disabled?: boolean; readonly readOnly?: boolean };
}

const LOCKS: readonly LockRow[] = [
  { name: 'read only by its input', own: { readOnly: true }, field: {} },
  { name: 'disabled by its input', own: { disabled: true }, field: {} },
  { name: 'read only by its FormField', own: {}, field: { readOnly: true } },
  { name: 'disabled by its FormField', own: {}, field: { disabled: true } },
];

interface ParentProps {
  readonly asked: boolean;
  readonly lock: LockRow | null;
  readonly follows: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** A parent that controls `open`: it takes a close over, or ignores the call. */
function Parent({ asked, lock, follows, onOpenChange }: ParentProps): ReactElement {
  const [closed, setClosed] = useState(false);
  return (
    <FormField {...lock?.field}>
      <Picker
        {...lock?.own}
        open={asked && !closed}
        onOpenChange={(open) => {
          onOpenChange(open);
          if (follows && !open) setClosed(true);
        }}
      />
    </FormField>
  );
}

describe.each([
  { parent: 'a parent that follows', follows: true },
  { parent: 'a parent that ignores the call', follows: false },
])('TimePicker closed by a lock, with $parent', ({ follows }) => {
  const calls = (spy: ReturnType<typeof vi.fn>): unknown[] => spy.mock.calls.map(([open]) => open as unknown);

  it.each(LOCKS)('reports one close when open and $name arrive together', (lock) => {
    const spy = vi.fn();
    const { rerender } = render(<Parent asked={false} lock={null} follows={follows} onOpenChange={spy} />);
    rerender(<Parent asked lock={lock} follows={follows} onOpenChange={spy} />);
    expect(calls(spy)).toEqual([false]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it.each(LOCKS)('reports one close when the open list turns $name', (lock) => {
    const spy = vi.fn();
    const { rerender } = render(<Parent asked lock={null} follows={follows} onOpenChange={spy} />);
    expect(screen.queryByRole('listbox')).not.toBeNull();
    expect(spy).not.toHaveBeenCalled();
    rerender(<Parent asked lock={lock} follows={follows} onOpenChange={spy} />);
    expect(calls(spy)).toEqual([false]);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});

const noon: TimePickerOptionConfig = ({ value }) => ({ disabled: value.getHours() === 9 && value.getMinutes() === 0 });
const half: TimePickerOptionConfig = ({ value }) => ({ disabled: value.getMinutes() === 30 });
const none: TimePickerOptionConfig = () => ({ disabled: false });

describe('TimePicker optionConfig per level', () => {
  it.each<{
    readonly name: string;
    readonly app?: TimePickerOptionConfig;
    readonly provider?: TimePickerOptionConfig;
    readonly own?: TimePickerOptionConfig;
    readonly disabled: readonly string[];
  }>([
    { name: 'the default disables nothing', disabled: [] },
    { name: 'the app config', app: noon, disabled: ['9:00 AM'] },
    { name: 'the provider over the app', app: noon, provider: half, disabled: ['9:30 AM'] },
    { name: 'the instance over the provider', app: noon, provider: half, own: none, disabled: [] },
  ])('$name', async ({ app, provider, own, disabled }) => {
    const user = userEvent.setup();
    const picker: ReactNode = <Picker min="09:00" max="10:00" optionConfig={own} />;
    render(
      <ConfigProvider timePicker={app ? { optionConfig: app } : {}}>
        {provider ? <TimePickerConfigProvider optionConfig={provider}>{picker}</TimePickerConfigProvider> : picker}
      </ConfigProvider>,
    );
    await user.click(trigger());
    const options = await screen.findAllByRole('option');
    expect(options.filter((option) => option.hasAttribute('data-disabled')).map((o) => o.textContent.trim())).toEqual(
      disabled,
    );
  });
});

describe('TimePicker list cost and tab stop', () => {
  it('asks optionConfig nothing while closed, also after a value or a prop change', async () => {
    const optionConfig = vi.fn(half);
    const host = renderPicker({ props: { optionConfig } });
    host.setValue(at(10, 0));
    host.setProps({ optionConfig, interval: '15m' });
    expect(optionConfig).not.toHaveBeenCalled();
    await openFromTrigger(host);
    expect(optionConfig).toHaveBeenCalled();
  });

  it('renders a content that is no tab stop, whatever the author writes', async () => {
    const user = userEvent.setup();
    render(
      <TimePicker.Root aria-label="Start" locale="en-US">
        <TimePicker.Field />
        <TimePicker.Trigger />
        <TimePicker.Content tabIndex={0} />
      </TimePicker.Root>,
    );
    await user.click(trigger());
    expect((await screen.findByRole('listbox')).getAttribute('tabindex')).toBe('-1');
  });
});

type CustomProps = Partial<TimePickerRootProps> & { readonly element?: TimePickerTriggerProps['render'] };

function Custom({ element: node, ...rest }: CustomProps): ReactElement {
  return (
    <TimePicker.Root aria-label="Start" locale="en-US" min="09:00" max="10:00" {...rest}>
      <TimePicker.Field />
      <TimePicker.Trigger nativeButton={false} render={node ?? <div />} />
      <TimePicker.Content />
    </TimePicker.Root>
  );
}

const element = (): HTMLElement => must(document.querySelector<HTMLElement>('.cck-time-picker__trigger'));

describe('TimePicker.Trigger with nativeButton={false}', () => {
  it('has no type and no disabled, and is a combobox with tabindex 0', () => {
    render(<Custom />);
    expect(element().tagName).toBe('DIV');
    expect(element().getAttribute('role')).toBe('combobox');
    expect(element().getAttribute('tabindex')).toBe('0');
    expect(element().hasAttribute('type')).toBe(false);
    expect(element().hasAttribute('disabled')).toBe(false);
  });

  it.each([
    { name: 'Enter', keys: '{Enter}' },
    { name: 'Space', keys: ' ' },
    { name: 'a press', keys: null },
  ])('opens with $name', async ({ keys }) => {
    const user = userEvent.setup();
    render(<Custom />);
    if (keys === null) await user.click(element());
    else {
      element().focus();
      await user.keyboard(keys);
    }
    expect(await screen.findByRole('listbox')).toBeTruthy();
  });

  it.each([
    { name: 'disabled', props: { disabled: true } },
    { name: 'read only', props: { readOnly: true } },
  ])('is -1 with aria-disabled and does nothing while $name', async ({ props }) => {
    const user = userEvent.setup();
    render(<Custom {...props} />);
    expect(element().getAttribute('tabindex')).toBe('-1');
    expect(element().getAttribute('aria-disabled')).toBe('true');
    expect(element().hasAttribute('disabled')).toBe(false);
    await user.click(element());
    element().focus();
    await user.keyboard('{Enter} ');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it.each([
    { name: 'an element', form: (ref: React.Ref<HTMLDivElement>) => <div ref={ref} className="mine" /> },
    {
      name: 'a function',
      form: (ref: React.Ref<HTMLDivElement>) => (props: object) => {
        const { className, ref: merged } = props as { className: string; ref: React.Ref<HTMLDivElement> };
        return (
          <div
            {...props}
            className={`${className} mine`}
            ref={(node) => {
              if (typeof merged === 'function') merged(node);
              if (typeof ref === 'object' && ref !== null) ref.current = node;
            }}
          />
        );
      },
    },
  ])('keeps the ref and the class with render as $name', ({ form }) => {
    const ref = createRef<HTMLDivElement>();
    render(<Custom element={form(ref)} />);
    expect(ref.current).toBe(element());
    expect(element().classList.contains('cck-time-picker__trigger')).toBe(true);
    expect(element().classList.contains('mine')).toBe(true);
  });

  it.each([
    { name: 'a div without nativeButton={false}', nativeButton: true, tag: <div /> },
    { name: 'a button with it', nativeButton: false, tag: <button type="button" /> },
  ])('logs a CocoKits error for $name', ({ nativeButton, tag }) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <TimePicker.Root aria-label="Start">
        <TimePicker.Trigger nativeButton={nativeButton} render={tag} />
      </TimePicker.Root>,
    );
    expect(error).toHaveBeenCalledWith(expect.stringContaining('CocoKits: <TimePicker.Trigger'));
  });

  it('moves focus off the trigger when it turns read only', () => {
    const { rerender } = render(<Custom />);
    element().focus();
    rerender(<Custom readOnly />);
    expect(focused()).toBe(segment('hour'));
    expect(root().hasAttribute('data-readonly')).toBe(true);
  });
});

describe.each([
  { name: 'read only', facts: { readOnly: true } },
  { name: 'disabled', facts: { disabled: true } },
])('TimePicker in a $name FormField', ({ facts }) => {
  it('reports no open from the trigger or Alt+ArrowDown', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <FormField {...facts}>
        <Picker onOpenChange={onOpenChange} />
      </FormField>,
    );
    await user.click(trigger());
    segment('hour').focus();
    fireEvent.keyDown(segment('hour'), { key: 'ArrowDown', altKey: true });
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes an open set from code with one report', () => {
    const onOpenChange = vi.fn();
    const picker = (open: boolean): ReactElement => (
      <FormField {...facts}>
        <Picker open={open} onOpenChange={onOpenChange} />
      </FormField>
    );
    const { rerender } = render(picker(false));
    rerender(picker(true));
    expect(onOpenChange.mock.calls.map(([open]) => open as boolean)).toEqual([false]);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('does not show the list of a defaultOpen picker when the field turns editable again', () => {
    const onOpenChange = vi.fn();
    const picker = (state: typeof facts | object): ReactElement => (
      <FormField {...state}>
        <Picker defaultOpen onOpenChange={onOpenChange} />
      </FormField>
    );
    const { rerender } = render(picker(facts));
    expect(onOpenChange.mock.calls.map(([open]) => open as boolean)).toEqual([false]);
    expect(screen.queryByRole('listbox')).toBeNull();
    rerender(picker({}));
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(trigger().disabled).toBe(false);
  });
});

describe('TimePicker.Trigger with nativeButton={false} in a disabled FormField', () => {
  it.each([
    { name: 'Enter', keys: '{Enter}' },
    { name: 'Space', keys: ' ' },
  ])('reports no open on $name', async ({ keys }) => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <FormField disabled>
        <Custom onOpenChange={onOpenChange} />
      </FormField>,
    );
    element().focus();
    expect(focused()).toBe(element());
    await user.keyboard(keys);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
