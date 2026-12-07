// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  content,
  dayButton,
  hiddenInputs,
  must,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  shown,
  stubTopLayer,
  trigger,
} from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('DatePicker anatomy', () => {
  it('renders the root, the field, the segments, the trigger, its icon and the hidden input from the root alone', () => {
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    const element = root();
    expect(element.getAttribute('role')).toBe('group');
    expect(element.getAttribute('data-state')).toBe('closed');
    expect(element.hasAttribute('data-filled')).toBe(true);
    const field = must(element.querySelector('.cck-date-picker__field'));
    expect(field.tagName).toBe('SPAN');
    expect(field.hasAttribute('role')).toBe(false);
    expect(field.children).toHaveLength(5);
    for (const child of field.children) expect(child.classList.contains('cck-date-picker__segment')).toBe(true);
    const button = trigger();
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.classList.contains('cck-date-picker__trigger')).toBe(true);
    expect(button.classList.contains('cck-popover__trigger')).toBe(true);
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(must(button.querySelector('.cck-date-picker__trigger-icon')).getAttribute('aria-hidden')).toBe('true');
    expect(element.lastElementChild).toBe(hiddenInputs()[0]);
    expect(content()).toBeNull();
    expect(shown()).toEqual(['12', '5', '2026']);
  });

  it('opens a popup with both classes and the dialog attributes, and picks a day', async () => {
    const user = userEvent.setup();
    const update = vi.fn();
    mountView(() => picker({ defaultValue: '2026-12-05', 'onUpdate:modelValue': update }));
    await user.click(trigger());
    await settle();
    const popup = must(content());
    expect(popup.classList.contains('cck-popover__content')).toBe(true);
    expect(popup.getAttribute('role')).toBe('dialog');
    expect(popup.getAttribute('aria-modal')).toBe('true');
    expect(popup.getAttribute('aria-label')).toBe('Calendar');
    expect(root().getAttribute('data-state')).toBe('open');
    await user.click(dayButton('2026-12-10'));
    expect(update).toHaveBeenCalledTimes(1);
    expect((update.mock.calls[0]?.[0] as Date).getDate()).toBe(10);
    await waitFor(() => {
      expect(content()).toBeNull();
    });
    await waitFor(() => {
      expect(document.activeElement).toBe(trigger());
    });
  });

  it('draws two fields and a separator in a range picker', () => {
    mountView(() => rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-09' } }));
    const fields = [...document.querySelectorAll('.cck-date-picker__field')];
    expect(fields.map((field) => field.getAttribute('data-position'))).toEqual(['start', 'end']);
    expect(must(document.querySelector('.cck-date-picker__separator')).textContent).toBe('\u2013');
    expect(segment('month', 'Start date')).toBeDefined();
    expect(screen.getAllByRole('spinbutton')).toHaveLength(6);
  });
});
