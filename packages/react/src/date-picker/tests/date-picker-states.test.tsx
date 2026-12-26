// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { Label } from '../../label';
import {
  content,
  frames,
  hiddenInputs,
  must,
  Picker,
  RangePicker,
  root,
  segment,
  spinbuttons,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(() => {
  stubTopLayer();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', {}, { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', { readOnly: true }, { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', { disabled: true }, { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, props, expected) => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" name="visit" {...props} />);
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content() !== null).toBe(expected.opens);
  });

  it('lets a read-only range picker cross between the fields with the two arrows only', async () => {
    const user = userEvent.setup();
    render(<RangePicker readOnly defaultValue={{ start: '2026-12-05', end: '2026-12-12' }} />);
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });
});

describe.each([
  ['DatePicker', Picker],
  ['DateRangePicker', RangePicker],
] as const)('%s in a read-only or disabled FormField', (_name, Root) => {
  const inField = (facts: { readonly readOnly?: boolean; readonly disabled?: boolean }, picker: ReactElement) => (
    <FormField {...facts}>
      <Label>Visit</Label>
      {picker}
    </FormField>
  );

  it('never opens and reports nothing when read-only', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(inField({ readOnly: true }, <Root onOpenChange={onOpenChange} />));
    must(spinbuttons()[0]).focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content()).toBeNull();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it.each([
    ['read-only, defaultOpen', { readOnly: true }, { defaultOpen: true }],
    ['disabled, defaultOpen', { disabled: true }, { defaultOpen: true }],
    ['read-only, open', { readOnly: true }, { open: true }],
  ])('shows nothing: %s', async (_case, facts, props) => {
    const onOpenChange = vi.fn();
    render(inField(facts, <Root {...props} onOpenChange={onOpenChange} />));
    await frames();
    expect(content()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe.each([
  ['DatePicker', Picker],
  ['DateRangePicker', RangePicker],
] as const)('%s after a lock is removed', (_name, Root) => {
  interface Facts {
    readonly readOnly?: boolean;
    readonly disabled?: boolean;
  }
  interface OpenProps {
    readonly open?: boolean;
    readonly defaultOpen?: boolean;
  }
  const locks = [
    ['the picker', 'read-only', { readOnly: true }],
    ['the picker', 'disabled', { disabled: true }],
    ['the FormField', 'read-only', { readOnly: true }],
    ['the FormField', 'disabled', { disabled: true }],
  ] as const;
  const onOpenChange = vi.fn<(open: boolean) => void>();
  const view = (source: (typeof locks)[number][0], facts: Facts, props: OpenProps = {}) => {
    const picker = <Root {...props} {...(source === 'the picker' ? facts : {})} onOpenChange={onOpenChange} />;
    return (
      <FormField {...(source === 'the FormField' ? facts : {})}>
        <Label>Visit</Label>
        {picker}
      </FormField>
    );
  };
  const reports = () => onOpenChange.mock.calls.map(([open]) => open);

  beforeEach(() => {
    onOpenChange.mockClear();
  });

  it.each(locks)('stays closed until a press on the trigger: %s was %s', async (source, _lock, facts) => {
    const user = userEvent.setup();
    const { rerender } = render(view(source, {}));
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    onOpenChange.mockClear();
    rerender(view(source, facts));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}));
    await frames();
    expect(content()).toBeNull();
    expect(reports()).toEqual([]);
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect(reports()).toEqual([true]);
  });

  it.each(locks)('shows a bound open again without a report: %s was %s', async (source, _lock, facts) => {
    const { rerender } = render(view(source, {}, { open: true }));
    await frames();
    expect(content()).not.toBeNull();
    rerender(view(source, facts, { open: true }));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}, { open: true }));
    await frames();
    expect(content()).not.toBeNull();
    expect(reports()).toEqual([]);
  });

  it.each(locks)('keeps a defaultOpen closed once enabled: %s was %s', async (source, _lock, facts) => {
    const { rerender } = render(view(source, facts, { defaultOpen: true }));
    await frames();
    expect(content()).toBeNull();
    rerender(view(source, {}, { defaultOpen: true }));
    await frames();
    expect(content()).toBeNull();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(reports()).toEqual([]);
  });
});

describe('DatePicker touched', () => {
  it('is not set by moving from a segment to the trigger or into the popup, and is set by leaving all', async () => {
    const user = userEvent.setup();
    render(
      <>
        <Picker defaultValue="2026-12-05" />
        <button>after</button>
      </>,
    );
    segment('day').focus();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Enter}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Escape}');
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    await act(async () => {
      await Promise.resolve();
    });
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    render(<Picker defaultValue="2026-12-05" />);
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});
