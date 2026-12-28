import { screen, waitFor } from '@testing-library/vue';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { defineComponent, h, nextTick, ref, shallowRef, type VNode } from 'vue';
import { expect } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import type { TimePickerOptionSelectedDetails } from '../index';
import { must, picker, trigger } from './fixtures';

/** A time of day on 5 Dec 2026. */
export const at = (hours: number, minutes: number, seconds = 0): Date => new Date(2026, 11, 5, hours, minutes, seconds);
/** The day, the time and the milliseconds of a value. */
export const parts = (date: Date | null): string | null =>
  date === null
    ? null
    : `${String(date.getDate())} ${String(date.getHours())}:${String(date.getMinutes())}:${String(date.getSeconds())}.${String(date.getMilliseconds())}`;

export const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
export const selectedText = (): string | undefined =>
  screen.queryByRole('option', { selected: true })?.textContent.trim();

/** What a rendered picker reported, and the setters of its host. */
export interface Host {
  readonly user: UserEvent;
  readonly values: (Date | null)[];
  readonly opens: boolean[];
  /** The times of `optionSelected`. */
  readonly chosen: Date[];
  /** The name of every report, in order. */
  readonly log: string[];
  value: () => Date | null;
  opened: () => boolean;
  setValue: (value: Date | null) => Promise<void>;
  setOpened: (open: boolean) => Promise<void>;
  setProps: (props: Record<string, unknown>) => Promise<void>;
}

interface HostOptions {
  readonly value?: Date | null;
  readonly props?: Record<string, unknown>;
  readonly wrap?: (picker: () => VNode) => VNode;
  /** The parts of the picker. When not set, the root draws its own. */
  readonly slot?: () => VNode[];
}

/** Renders a controlled picker, 9:00 to 11:00 every 30 minutes, before a button that is outside it. */
export function renderPicker({ value: start = null, props = {}, wrap, slot }: HostOptions = {}): Host {
  const values: (Date | null)[] = [];
  const opens: boolean[] = [];
  const chosen: Date[] = [];
  const log: string[] = [];
  const value = shallowRef<Date | null>(start);
  const open = ref(false);
  const extra = shallowRef(props);
  const Controlled = defineComponent({
    setup() {
      const build = (): VNode =>
        picker(
          {
            min: '09:00',
            max: '11:00',
            interval: '30m',
            modelValue: value.value,
            'onUpdate:modelValue': (next: Date | null) => {
              value.value = next;
              values.push(next);
              log.push('value');
            },
            open: open.value,
            'onUpdate:open': (next: boolean) => {
              open.value = next;
              opens.push(next);
              log.push('open');
            },
            onOptionSelected: (details: TimePickerOptionSelectedDetails) => {
              chosen.push(details.value);
              log.push('optionSelected');
            },
            ...extra.value,
          },
          slot,
        );
      return () => [wrap ? wrap(build) : build(), h('button', { type: 'button' }, 'Outside')];
    },
  });
  const user = userEvent.setup();
  mountView(() => h(Controlled));
  return {
    user,
    values,
    opens,
    chosen,
    log,
    value: () => value.value,
    opened: () => open.value,
    setValue: async (next) => {
      value.value = next;
      await nextTick();
      await nextTick();
    },
    setOpened: async (next) => {
      open.value = next;
      await nextTick();
    },
    setProps: async (next) => {
      extra.value = next;
      await nextTick();
    },
  };
}

export const listShown = async (): Promise<HTMLElement> => screen.findByRole('listbox');
export const listGone = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole('listbox')).toBeNull();
  });
};
export const openFromTrigger = async ({ user }: Host): Promise<HTMLElement> => {
  await user.click(trigger());
  return listShown();
};
/** The element that has focus. */
export const focused = (): Element => must(document.activeElement);
