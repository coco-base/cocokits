// @vitest-environment jsdom
import { createApp, defineComponent, h, nextTick, shallowRef, type App, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { Input } from '../../input';
import { must, nextTask } from './choice-helpers';

let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = '';
});

interface Control {
  readonly name: string;
  readonly view: (value: unknown, onUpdate: (next: unknown) => void) => VNode;
  readonly old: unknown;
  readonly changed: unknown;
  /** Changes the control as the browser does for the user. */
  readonly change: (element: HTMLInputElement) => void;
  readonly shown: (element: HTMLInputElement) => unknown;
}

const controls: readonly Control[] = [
  {
    name: 'Checkbox',
    view: (modelValue, onUpdate) =>
      h(Checkbox as Component, { modelValue, 'onUpdate:modelValue': onUpdate }, () => 'Accept'),
    old: false,
    changed: true,
    change: (element) => {
      element.click();
    },
    shown: (element) => element.checked,
  },
  {
    name: 'Input',
    view: (modelValue, onUpdate) =>
      h(Input as Component, { 'aria-label': 'Name', modelValue, 'onUpdate:modelValue': onUpdate }),
    old: 'Ada',
    changed: 'Grace',
    change: (element) => {
      element.value = 'Grace';
      element.dispatchEvent(new Event('input', { bubbles: true }));
    },
    shown: (element) => element.value,
  },
];

/** What the parent does in the handler of the change event. `write` sets the value that it passes to the control. */
interface Parent {
  readonly when: string;
  readonly handle: (write: (value: unknown) => void, old: unknown, next: unknown) => unknown;
  /** Whether the control shows the old value again. */
  readonly isForcedBack: boolean;
}

const parents: readonly Parent[] = [
  { when: 'does nothing', handle: () => undefined, isForcedBack: false },
  {
    when: 'sets only the old value',
    handle: (write, old) => {
      write(old);
    },
    isForcedBack: false,
  },
  {
    when: 'sets the new and then the old value in the handler',
    handle: (write, old, next) => {
      write(next);
      write(old);
    },
    isForcedBack: false,
  },
  {
    when: 'takes the new value and writes the old one after nextTick',
    handle: async (write, old, next) => {
      write(next);
      await nextTick();
      write(old);
    },
    isForcedBack: true,
  },
  {
    when: 'takes the new value and writes the old one in a later task',
    handle: async (write, old, next) => {
      write(next);
      await nextTask();
      await nextTask();
      write(old);
    },
    isForcedBack: true,
  },
];

const table = controls.flatMap((control) => parents.map((parent) => ({ ...control, ...parent })));

// A real app and plain DOM events, so Vue schedules its renders as in a browser.
describe('a parent that does not want the change of the user', () => {
  it.each(table)('$name: the parent $when, forced back: $isForcedBack', async (row) => {
    const value = shallowRef(row.old);
    const reports: unknown[] = [];
    const write = (next: unknown): void => {
      value.value = next;
    };
    const Parent = defineComponent({
      setup: () => () =>
        row.view(value.value, (next) => {
          reports.push(next);
          void row.handle(write, row.old, next);
        }),
    });
    app = createApp(Parent);
    app.mount(document.body.appendChild(document.createElement('div')));
    const element = must(document.querySelector('input'));
    expect(row.shown(element)).toBe(row.old);
    row.change(element);
    for (let task = 0; task < 5; task += 1) await nextTask();
    expect(row.shown(element)).toBe(row.isForcedBack ? row.old : row.changed);
    expect(reports).toEqual([row.changed]);
  });
});
