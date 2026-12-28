import { userEvent, type UserEvent } from '@testing-library/user-event';
import { screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { FormField } from '../../form-field';
import type { DateTimeControl } from './date-time-controls';
import { mountView, pick } from './mount-helpers';

/** Lets the observer of the fieldset, the renders and the frames of a popup run. */
export async function settle(): Promise<void> {
  for (let round = 0; round < 3; round += 1) await new Promise((resolve) => setTimeout(resolve, 5));
}

/** What disables the control: its own prop, its FormField or a fieldset around both. */
export type Lock = 'disabled' | 'field' | 'fieldset';

/** What a control in a FormField and a fieldset reported, and the ways to lock it. */
export interface Host {
  readonly user: UserEvent;
  /** The names of the reports: `value`, `open`, `focus`, `blur`. */
  readonly log: string[];
  readonly root: () => HTMLElement;
  readonly segment: () => HTMLElement;
  readonly trigger: () => HTMLElement;
  /** The exposed `focus()` of the control. */
  readonly callFocus: () => void;
  readonly shown: () => string[];
  readonly fieldset: () => HTMLFieldSetElement;
  readonly set: (props: Record<string, unknown>) => Promise<void>;
  readonly lock: (by: Lock) => Promise<void>;
  readonly unlock: () => Promise<void>;
  /** Focus events, blur events, touched and `data-focused`. */
  readonly report: () => readonly [number, number, boolean, boolean];
}

/** Mounts a control with its start value in a FormField and a fieldset, beside a button that is outside it. */
export async function mountControl(control: DateTimeControl, start: Record<string, unknown> = {}): Promise<Host> {
  const log: string[] = [];
  const props = ref<Record<string, unknown>>(start);
  const locked = ref<Lock | null>(null);
  const handle = ref<{ focus(): void } | null>(null);
  const { container } = mountView(() => [
    h('fieldset', { disabled: locked.value === 'fieldset' }, [
      h(FormField, { disabled: locked.value === 'field' }, () =>
        h(control.component, {
          ref: handle,
          'aria-label': 'Visit',
          locale: 'en-US',
          defaultValue: control.start(),
          disabled: locked.value === 'disabled' ? true : undefined,
          'onUpdate:modelValue': () => log.push('value'),
          'onUpdate:open': () => log.push('open'),
          onFocus: () => log.push('focus'),
          onBlur: () => log.push('blur'),
          ...props.value,
        }),
      ),
    ]),
    h('button', { type: 'button' }, 'Outside'),
  ]);
  await settle();
  const count = (name: string): number => log.filter((entry) => entry === name).length;
  const root = (): HTMLElement =>
    pick(container, '.cck-date-field, .cck-time-field, .cck-date-picker, .cck-time-picker');
  return {
    user: userEvent.setup(),
    log,
    root,
    segment: () => pick(root(), `[role="spinbutton"][data-type="${control.unit}"]`),
    trigger: () => pick(root(), 'button'),
    callFocus: () => handle.value?.focus(),
    shown: () => [...root().querySelectorAll('[role="spinbutton"]')].map((element) => element.textContent),
    fieldset: () => pick(container, 'fieldset') as HTMLFieldSetElement,
    set: async (next) => {
      props.value = next;
      await settle();
    },
    lock: async (by) => {
      locked.value = by;
      await settle();
    },
    unlock: async () => {
      locked.value = null;
      await settle();
    },
    report: () => [
      count('focus'),
      count('blur'),
      root().hasAttribute('data-touched'),
      root().hasAttribute('data-focused'),
    ],
  };
}

export const outside = (): HTMLElement => screen.getByText('Outside');
