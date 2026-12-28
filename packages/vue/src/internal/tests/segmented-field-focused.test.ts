// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FormField } from '../../form-field';
import { TimeFieldRoot } from '../../time-field';
import { TimePickerRoot } from '../../time-picker';
import { mountView } from './mount-helpers';

const stop = (event: Event): void => {
  event.stopImmediatePropagation();
};
afterEach(() => {
  window.removeEventListener('focusout', stop, true);
  cleanup();
  vi.restoreAllMocks();
});

const segment = (name: string): HTMLElement => screen.getByRole('spinbutton', { name: new RegExp(`^${name}`, 'i') });
const root = (): HTMLElement => screen.getByRole('group');

describe.each<{ name: string; ui: (props: Record<string, unknown>) => VNode }>([
  { name: 'a Time field', ui: (props) => h(TimeFieldRoot, props) },
  { name: 'a Time picker', ui: (props) => h(TimePickerRoot, props) },
])('data-focused of $name', ({ ui }) => {
  const mountControl = (field: Ref<Record<string, unknown>> = ref({})) => {
    const props = ref<Record<string, unknown>>({ granularity: 'second' });
    const events = { onFocus: vi.fn(), onBlur: vi.fn() };
    const make = (): VNode =>
      ui({ 'aria-label': 'Start', locale: 'en-US', defaultValue: '2026-12-05T09:30:15', ...events, ...props.value });
    mountView(() => [h(FormField, field.value, make), h('button', null, 'Outside')]);
    const set = async (next: Record<string, unknown>): Promise<void> => {
      props.value = next;
      await nextTick();
      await nextTick();
    };
    return { events, set };
  };

  it('goes when the focused segment is removed and the browser sends no focusout, without a blur or touched', async () => {
    const { events, set } = mountControl();
    window.addEventListener('focusout', stop, true);
    segment('second').focus();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(true);
    await set({ granularity: 'minute' });
    expect(document.activeElement).toBe(document.body);
    expect(root().hasAttribute('data-focused')).toBe(false);
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(events.onBlur).not.toHaveBeenCalled();
    segment('hour').focus();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(true);
    expect(events.onFocus).toHaveBeenCalledTimes(2);
  });

  it('stays when another segment is removed', async () => {
    const { set } = mountControl();
    segment('hour').focus();
    await set({ granularity: 'minute' });
    expect(document.activeElement).toBe(segment('hour'));
    expect(root().hasAttribute('data-focused')).toBe(true);
  });

  it.each([
    { by: 'its own prop', own: { disabled: true }, field: {} },
    { by: 'its FormField', own: {}, field: { disabled: true } },
  ])('goes when it is disabled by $by, and does not come back', async ({ own, field }) => {
    const facts = ref({});
    const { set } = mountControl(facts);
    segment('hour').focus();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(true);
    facts.value = field;
    await set(own);
    // A browser takes the focus from an element that is no longer focusable. jsdom does not, so another one takes it.
    screen.getByText('Outside').focus();
    await nextTick();
    await nextTick();
    expect(root().hasAttribute('data-focused')).toBe(false);
    facts.value = {};
    await set({});
    expect(root().hasAttribute('data-focused')).toBe(false);
  });
});
