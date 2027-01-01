// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { FormField } from '../../form-field';
import { nextTask } from '../../internal/tests/choice-fixtures';
import { loseFocusUnheard } from '../../internal/tests/focus-fixtures';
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

type LockSource = 'the picker' | 'its FormField' | 'a fieldset';
interface LockRow {
  readonly lock: 'disabled' | 'read only';
  readonly by: LockSource;
}

const LOCKS: readonly LockRow[] = [
  { lock: 'read only', by: 'the picker' },
  { lock: 'disabled', by: 'the picker' },
  { lock: 'read only', by: 'its FormField' },
  { lock: 'disabled', by: 'its FormField' },
  { lock: 'disabled', by: 'a fieldset' },
];

describe('TimePicker closed by a lock', () => {
  const onOpenChange = vi.fn<NonNullable<TimePickerRootProps['onOpenChange']>>();
  const reports = (): boolean[] => onOpenChange.mock.calls.map(([open]) => open);
  const list = (): HTMLElement | null => screen.queryByRole('listbox');
  const view = (row: LockRow | null, props: Partial<TimePickerRootProps> = {}): ReactElement => {
    const facts = row?.lock === 'disabled' ? { disabled: true } : { readOnly: true };
    return (
      <fieldset disabled={row?.by === 'a fieldset'}>
        <FormField {...(row?.by === 'its FormField' && facts)}>
          <Picker {...props} {...(row?.by === 'the picker' && facts)} onOpenChange={onOpenChange} />
        </FormField>
        <button type="button">after</button>
      </fieldset>
    );
  };
  /** The picker hears of its fieldset from a mutation observer. */
  const settle = async (): Promise<void> => {
    await act(nextTask);
  };

  const focusOn = (target: HTMLElement): void => {
    act(() => {
      target.focus();
    });
  };

  beforeEach(() => {
    onOpenChange.mockReset();
  });

  it.each(LOCKS)('reports nothing, and only the next opening by the user: $lock by $by', async (row) => {
    const user = userEvent.setup();
    const { rerender } = render(view(null));
    await user.click(trigger());
    expect(list()).not.toBeNull();
    onOpenChange.mockClear();
    rerender(view(row));
    await settle();
    expect(list()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    // The blur that a browser sends for the locked trigger adds nothing.
    await user.click(screen.getByText('after'));
    rerender(view(null));
    await settle();
    expect(list()).toBeNull();
    expect(reports()).toEqual([]);
    await user.click(trigger());
    expect(list()).not.toBeNull();
    await user.keyboard('{Escape}');
    expect(list()).toBeNull();
    expect(reports()).toEqual([true, false]);
  });

  // Firefox and WebKit take the focus from the disabled trigger before the picker hears of its fieldset.
  it.each([
    { how: 'opened by the user', props: {} },
    { how: 'a bound open', props: { open: true } },
  ])('reports nothing for the blur of a fieldset that becomes disabled: $how', async ({ props }) => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(view(null, { ...props, onBlur }));
    if (props.open === undefined) await user.click(trigger());
    else focusOn(trigger());
    expect(list()).not.toBeNull();
    onOpenChange.mockClear();
    await act(async () => {
      must(document.querySelector('fieldset')).disabled = true;
      loseFocusUnheard();
      fireEvent.focusOut(trigger());
      await nextTask();
    });
    expect(list()).toBeNull();
    expect(reports()).toEqual([]);
    expect(onBlur).toHaveBeenCalledOnce();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it.each(LOCKS)('hides a bound open without a report, and shows it again after: $lock by $by', async (row) => {
    const user = userEvent.setup();
    const { rerender } = render(view(null, { open: true }));
    expect(list()).not.toBeNull();
    rerender(view(row, { open: true }));
    await settle();
    expect(list()).toBeNull();
    rerender(view(null, { open: true }));
    await settle();
    expect(list()).not.toBeNull();
    expect(document.querySelector('[role="option"][data-highlighted]')).not.toBeNull();
    expect(reports()).toEqual([]);
    trigger().focus();
    await user.keyboard('{Escape}');
    expect(reports()).toEqual([false]);
  });

  it.each(
    LOCKS.flatMap((row) => [
      { ...row, how: 'an open that arrives with it', first: { open: false }, then: { open: true } },
      { ...row, how: 'a defaultOpen', first: null, then: { defaultOpen: true } },
    ]),
  )('never shows $how, not even for one render: $lock by $by', async ({ first, then, ...row }) => {
    const states = new Set<unknown>();
    const seen: TimePickerRootProps['render'] = (props) => {
      states.add((props as { 'data-state'?: string })['data-state']);
      return <div {...props} />;
    };
    // The lock of a fieldset is read after the commit, so it is there first and its first render does not count.
    const isFieldset = row.by === 'a fieldset';
    const { rerender } = render(view(first === null || isFieldset ? row : null, { render: seen, ...(first ?? then) }));
    await settle();
    if (isFieldset) states.clear();
    rerender(view(row, { render: seen, ...then }));
    await settle();
    expect([...states]).toEqual(['closed']);
    expect(list()).toBeNull();
    if (first === null) {
      rerender(view(null, { render: seen, ...then }));
      await settle();
      expect(list()).toBeNull();
    }
    expect(reports()).toEqual([]);
  });

  const NINE = [{ value: '09:00', label: 'Nine' }];

  it.each([
    { how: 'opens a bound open when its options arrive', props: { open: true }, opens: true, reported: [false] },
    {
      how: 'keeps a defaultOpen closed until the user opens it',
      props: { defaultOpen: true },
      opens: false,
      reported: [true],
    },
  ])('closes a list without options and reports nothing, then $how', async ({ props, opens, reported }) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const { rerender } = render(view(null, { options: [], ...props }));
    expect(list()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    rerender(view(null, { options: NINE, ...props }));
    expect(list() !== null).toBe(opens);
    expect(document.querySelector('[role="option"][data-highlighted]') !== null).toBe(opens);
    expect(reports()).toEqual([]);
    await user.click(trigger());
    expect(reports()).toEqual(reported);
  });

  it('opens no list without options after the user opened it over a false `open`', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = userEvent.setup();
    const { rerender } = render(view(null, { options: NINE, open: false }));
    await user.click(trigger());
    expect(list()).not.toBeNull();
    expect(reports()).toEqual([true]);
    rerender(view(null, { options: [], open: false }));
    expect(list()).toBeNull();
    rerender(view(null, { options: [], open: true }));
    expect(list()).toBeNull();
    expect(reports()).toEqual([true]);
  });

  it('reports each close that the parent cancels, also with no option to highlight', async () => {
    const user = userEvent.setup();
    onOpenChange.mockImplementation((_, details) => {
      details.cancel();
    });
    render(view(null, { options: NINE, optionConfig: () => ({ disabled: true }), open: true }));
    trigger().focus();
    await user.keyboard('{Escape}');
    await user.keyboard('{Escape}');
    expect(list()).not.toBeNull();
    expect(reports()).toEqual([false, false]);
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

  it('reports nothing for an open set from code', () => {
    const onOpenChange = vi.fn();
    const picker = (open: boolean): ReactElement => (
      <FormField {...facts}>
        <Picker open={open} onOpenChange={onOpenChange} />
      </FormField>
    );
    const { rerender } = render(picker(false));
    rerender(picker(true));
    expect(onOpenChange).not.toHaveBeenCalled();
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
    expect(onOpenChange).not.toHaveBeenCalled();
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
