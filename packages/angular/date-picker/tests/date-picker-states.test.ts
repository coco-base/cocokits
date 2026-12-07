import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports } from '../index';
import { content, frames, hiddenInputs, root, segment, spinbuttons, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];
const value = new Date(2026, 11, 5);

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', '', { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', 'readonly', { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', 'disabled', { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, attrs, expected) => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" name="visit" [value]="v" ${attrs} />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await frames();
    expect(content() !== null).toBe(expected.opens);
  });
});

describe('DatePicker touched and focused', () => {
  it('is not touched by moving from a segment to the trigger or into the popup, and is touched by leaving all', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" /><button type="button">after</button>`,
      {
        imports,
        componentProperties: { v: value },
      },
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
    await frames();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: value },
    });
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});

describe('DatePicker naming', () => {
  it('warns once in development when nothing names the picker', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-date-picker locale="en-US" />`, { imports });
    await frames();
    expect(warn.mock.calls.filter(([message]) => String(message).includes('has no accessible name'))).toHaveLength(1);
  });
});
