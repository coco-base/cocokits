import { Component, Injector, afterNextRender, effect, inject, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { CckInputImports } from '@cocokits/angular/input';

interface Control {
  readonly name: string;
  readonly binding: string;
  readonly template: string;
  readonly old: unknown;
  readonly changed: unknown;
  /** Changes the control as the browser does for the user. */
  readonly change: (element: HTMLInputElement) => void;
  readonly shown: (element: HTMLInputElement) => unknown;
  /** What the parent holds after the change when it does nothing itself. */
  readonly heldByBinding: unknown;
}

const checkbox = {
  name: 'Checkbox',
  old: false,
  changed: true,
  change: (element: HTMLInputElement) => {
    element.click();
  },
  shown: (element: HTMLInputElement) => element.checked,
};
const text = {
  name: 'Input',
  old: 'Ada',
  changed: 'Grace',
  change: (element: HTMLInputElement) => {
    element.value = 'Grace';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  },
  shown: (element: HTMLInputElement) => element.value,
};
const controls: readonly Control[] = [
  {
    ...checkbox,
    binding: '[checked] with (checkedChange)',
    heldByBinding: checkbox.old,
    template: `<cck-checkbox [checked]="value()" (checkedChange)="onChange($event)">Accept</cck-checkbox>`,
  },
  {
    ...text,
    binding: '[value] with (valueChange)',
    heldByBinding: text.old,
    template: `<input cckInput aria-label="Name" [value]="value()" (valueChange)="onChange($event)" />`,
  },
];
/** The binding writes the new value into the signal of the parent by itself, before the handler runs. */
const twoWay: readonly Control[] = [
  {
    ...checkbox,
    binding: '[(checked)]',
    heldByBinding: checkbox.changed,
    template: `<cck-checkbox [(checked)]="value" (checkedChange)="onChange($event)">Accept</cck-checkbox>`,
  },
  {
    ...text,
    binding: '[(value)]',
    heldByBinding: text.changed,
    template: `<input cckInput aria-label="Name" [(value)]="value" (valueChange)="onChange($event)" />`,
  },
];

const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

type Write = (value: unknown) => void;
/** What the parent does with a change. `write` sets the value that it passes to the control. */
interface Parent {
  readonly when: string;
  /** In the handler of the change event. */
  readonly handle: ((write: Write, old: unknown, next: unknown, injector: Injector) => unknown) | undefined;
  /** Whether the control shows the old value again. */
  readonly isForcedBack: boolean;
}

const parents: readonly Parent[] = [
  { when: 'does nothing', handle: undefined, isForcedBack: false },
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
    when: 'takes the new value and writes the old one in afterNextRender',
    handle: (write, old, next, injector) => {
      write(next);
      afterNextRender(
        () => {
          write(old);
        },
        { injector },
      );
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

/** Renders the control in a parent, lets the user change it, and returns what it shows, what the parent holds and the reports. */
async function changeByUser(control: Control, handle: Parent['handle'], writesBackInEffect = false) {
  const { template, old, change, shown } = control;
  const reports: unknown[] = [];
  @Component({ imports: [...CckCheckboxImports, ...CckInputImports], template })
  class Host {
    // The template gives the signal to one control, whose type of value this test does not know.
    readonly value = signal(old as never);
    private readonly injector = inject(Injector);

    constructor() {
      effect(() => {
        if (writesBackInEffect && this.value() !== old) this.value.set(old as never);
      });
    }

    protected onChange(next: unknown): void {
      reports.push(next);
      void handle?.(
        (value) => {
          this.value.set(value as never);
        },
        old,
        next,
        this.injector,
      );
    }
  }
  const { fixture } = await render(Host);
  const element = document.querySelector('input') ?? expect.fail('Expected an input.');
  expect(shown(element)).toBe(old);
  change(element);
  for (let task = 0; task < 5; task += 1) await nextTask();
  await fixture.whenStable();
  return { shown: shown(element), held: fixture.componentInstance.value() as unknown, reports };
}

// Zoneless, with plain DOM events and no forced render, so Angular schedules its renders as in a browser.
describe('a parent that does not want the change of the user', () => {
  it.each([...controls, ...twoWay].flatMap((control) => parents.map((parent) => ({ ...control, ...parent }))))(
    '$name, $binding: the parent $when, forced back: $isForcedBack',
    async ({ handle, isForcedBack, ...control }) => {
      const result = await changeByUser(control, handle);
      expect(result).toEqual({
        shown: isForcedBack ? control.old : control.changed,
        held: handle ? control.old : control.heldByBinding,
        reports: [control.changed],
      });
    },
  );

  // The effect runs before the template of the parent passes the new value, so the control never receives it.
  it.each([...controls, ...twoWay])(
    '$name, $binding: an effect() that writes the old value back is too early and forces nothing',
    async (control) => {
      const result = await changeByUser(
        control,
        (write, _old, next) => {
          write(next);
        },
        true,
      );
      // The parent holds the old value, so the effect did write it, and the control still shows the other one.
      expect(result).toEqual({ shown: control.changed, held: control.old, reports: [control.changed] });
    },
  );
});
