// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import {
  content,
  hiddenInputs,
  mountView,
  picker,
  rangePicker,
  root,
  segment,
  settle,
  spinbuttons,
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

describe('DatePicker disabled and read-only', () => {
  it.each([
    ['normal', {}, { tabindex: true, triggerDisabled: false, opens: true, inputDisabled: false }],
    ['readonly', { readonly: true }, { tabindex: true, triggerDisabled: true, opens: false, inputDisabled: false }],
    ['disabled', { disabled: true }, { tabindex: false, triggerDisabled: true, opens: false, inputDisabled: true }],
  ])('%s', async (_name, props, expected) => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05', name: 'visit', ...props }));
    expect(spinbuttons().every((element) => element.hasAttribute('tabindex') === expected.tabindex)).toBe(true);
    expect(trigger().hasAttribute('disabled')).toBe(expected.triggerDisabled);
    expect(hiddenInputs()[0]?.disabled).toBe(expected.inputDisabled);
    await user.click(trigger());
    segment('day').focus();
    await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle();
    expect(content() !== null).toBe(expected.opens);
  });

  it('lets a read-only range picker cross between the fields with the two arrows only', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ readonly: true, defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it.each([
    ['DatePicker', picker],
    ['DateRangePicker', rangePicker],
  ])('%s in a read-only or disabled FormField never opens and reports nothing', async (_name, control) => {
    const user = userEvent.setup();
    for (const [facts, props] of [
      [{ readonly: true }, {}],
      [{ readonly: true }, { defaultOpen: true }],
      [{ disabled: true }, { defaultOpen: true }],
    ] as const) {
      const onOpen = vi.fn();
      mountView(() => h(FormField, facts, { default: () => control({ ...props, 'onUpdate:open': onOpen }) }));
      await settle();
      spinbuttons()[0]?.focus();
      await user.keyboard('{Alt>}{ArrowDown}{/Alt}');
      await settle();
      expect(content(), JSON.stringify([facts, props])).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it.each(['readonly', 'disabled'] as const)(
    'closes an open popup without a report when the FormField becomes %s',
    async (fact) => {
      const on = ref(false);
      const onOpen = vi.fn();
      const onValue = vi.fn();
      mountView(() =>
        h(
          FormField,
          { [fact]: on.value },
          { default: () => picker({ defaultOpen: true, 'onUpdate:open': onOpen, 'onUpdate:modelValue': onValue }) },
        ),
      );
      await settle();
      expect(content()).not.toBeNull();
      on.value = true;
      await settle();
      expect(content()).toBeNull();
      expect(onOpen).not.toHaveBeenCalled();
      expect(onValue).not.toHaveBeenCalled();
    },
  );

  it('is disabled by a disabled fieldset: segments, trigger and inputs', async () => {
    mountView(() => h('fieldset', { disabled: true }, [picker({ name: 'visit', defaultValue: '2026-12-05' })]));
    await settle();
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(hiddenInputs()[0]?.disabled).toBe(true);
    expect(segment('day').hasAttribute('tabindex')).toBe(false);
    expect(trigger().hasAttribute('disabled')).toBe(true);
  });
});

describe('DatePicker touched and focused', () => {
  it('is not touched by moving from a segment to the trigger or into the popup, and is touched by leaving all', async () => {
    const user = userEvent.setup();
    mountView(() => [picker({ defaultValue: '2026-12-05' }), h('button', null, 'after')]);
    segment('day').focus();
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Enter}');
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.keyboard('{Escape}');
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(false);
    await user.tab();
    await settle();
    expect(root().hasAttribute('data-touched')).toBe(true);
  });

  it('emits focus and blur only when focus enters or leaves the whole picker', async () => {
    const user = userEvent.setup();
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    mountView(() => [picker({ defaultValue: '2026-12-05', onFocus, onBlur }), h('button', null, 'after')]);
    await user.click(segment('day'));
    await user.tab();
    await user.tab();
    expect(document.activeElement).toBe(trigger());
    await user.keyboard('{Enter}');
    await settle();
    await user.keyboard('{Escape}');
    await settle();
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    await settle();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('tracks data-focused while a segment has focus', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    expect(root().hasAttribute('data-focused')).toBe(false);
    await user.click(segment('day'));
    expect(root().hasAttribute('data-focused')).toBe(true);
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});

describe('DateRangePicker between the two fields', () => {
  it('moves focus to the first end segment when a digit fills the last start segment', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker());
    segment('year', 'Start date').focus();
    await user.keyboard('2026');
    expect(document.activeElement).toBe(segment('month', 'End date'));
  });

  it('moves with ArrowRight, ArrowLeft and Backspace, and keeps focus at the outer edges', async () => {
    const user = userEvent.setup();
    mountView(() => rangePicker({ defaultValue: { start: '2026-12-05', end: '2026-12-12' } }));
    segment('year', 'Start date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('month', 'End date'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
    segment('month', 'Start date').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month', 'Start date'));
    segment('year', 'End date').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year', 'End date'));
    cleanup();
    mountView(() => rangePicker());
    segment('month', 'End date').focus();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(segment('year', 'Start date'));
  });

  it('keeps focus at the ends of a Date picker', async () => {
    const user = userEvent.setup();
    mountView(() => picker({ defaultValue: '2026-12-05' }));
    segment('year').focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(segment('year'));
    segment('month').focus();
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(segment('month'));
  });
});
