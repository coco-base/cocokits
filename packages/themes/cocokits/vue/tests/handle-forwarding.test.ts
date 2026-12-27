// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render, screen } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChipList, SliderRoot, SliderThumb, SliderTrack } from '../src/index';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

interface Handle {
  focus(options?: FocusOptions): void;
  reset(): void;
}

type Case = readonly [name: string, role: string, view: (props: Record<string, unknown>) => VNode];

const cases: readonly Case[] = [
  ['ChipList', 'textbox', (props) => h(ChipList, { ariaLabel: 'Toppings', ...props })],
  [
    'SliderRoot',
    'slider',
    (props) => h(SliderRoot, { ariaLabel: 'Volume', ...props }, () => h(SliderTrack, null, () => h(SliderThumb))),
  ],
];

describe('the methods of the themed controls', () => {
  it.each(cases)('%s: focus() passes the options on to the control', (_name, role, view) => {
    const handle = ref<Handle | null>(null);
    render(() => view({ ref: handle }));
    const control = screen.getByRole(role);
    const focus = vi.spyOn(control, 'focus');
    handle.value?.focus({ preventScroll: true });
    expect(document.activeElement).toBe(control);
    expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
  });

  it.each(cases)('%s: reset() clears the touched fact', async (_name, _role, view) => {
    const handle = ref<Handle | null>(null);
    const { container } = render(() => view({ ref: handle }));
    await userEvent.tab();
    await userEvent.tab();
    expect(container.querySelector('[data-touched]')).not.toBeNull();
    handle.value?.reset();
    await nextTick();
    expect(container.querySelector('[data-touched]')).toBeNull();
  });
});
