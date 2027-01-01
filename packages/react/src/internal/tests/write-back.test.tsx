// @vitest-environment jsdom
import { Fragment, StrictMode, useEffect, useState, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Checkbox } from '../../checkbox';
import { Input } from '../../input';
import { must, nextTask } from './choice-fixtures';

let root: Root | undefined;
beforeEach(() => {
  // No `act`: React schedules its renders as in a browser.
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', false);
});
afterEach(() => {
  root?.unmount();
  root = undefined;
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
});

interface Control {
  readonly name: string;
  readonly view: (value: unknown, onChange: (next: unknown) => void) => ReactElement;
  readonly old: unknown;
  readonly changed: unknown;
  /** Changes the control as the browser does for the user. */
  readonly change: (element: HTMLInputElement) => void;
  readonly shown: (element: HTMLInputElement) => unknown;
}

const controls: readonly Control[] = [
  {
    name: 'Checkbox',
    view: (value, onChange) => (
      <Checkbox checked={value as boolean} onCheckedChange={onChange}>
        Accept
      </Checkbox>
    ),
    old: false,
    changed: true,
    change: (element) => {
      element.click();
    },
    shown: (element) => element.checked,
  },
  {
    name: 'Input',
    view: (value, onChange) => <Input aria-label="Name" value={value as string} onValueChange={onChange} />,
    old: 'Ada',
    changed: 'Grace',
    change: (element) => {
      // React ignores an input event when its own value setter wrote the text.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(element, 'Grace');
      element.dispatchEvent(new Event('input', { bubbles: true }));
    },
    shown: (element) => element.value,
  },
];

type Write = (value: unknown) => void;
/** What the parent does with a change. `write` sets the value that it passes to the control. */
interface Parent {
  readonly when: string;
  /** In the handler of the change event. */
  readonly handle?: (write: Write, old: unknown, next: unknown) => unknown;
  /** In an effect, after the control has rendered the value. */
  readonly afterRender?: (write: Write, old: unknown) => void;
  /** Whether the control shows the old value again. */
  readonly isForcedBack: boolean;
}

const parents: readonly Parent[] = [
  { when: 'does nothing', isForcedBack: false },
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
    when: 'takes the new value and writes the old one in useEffect',
    handle: (write, _old, next) => {
      write(next);
    },
    afterRender: (write, old) => {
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

const table = controls.flatMap((control) =>
  parents.flatMap((parent) => [true, false].map((isStrict) => ({ ...control, ...parent, isStrict }))),
);

describe('a parent that does not want the change of the user', () => {
  it.each(table)(
    '$name: the parent $when, forced back: $isForcedBack (StrictMode: $isStrict)',
    async ({ isStrict, isForcedBack, view, old, changed, change, shown, handle, afterRender }) => {
      const reports: unknown[] = [];
      function Parent(): ReactElement {
        const [value, setValue] = useState(old);
        useEffect(() => {
          if (value !== old) afterRender?.(setValue, old);
        }, [value]);
        return view(value, (next) => {
          reports.push(next);
          void handle?.(setValue, old, next);
        });
      }
      const Mode = isStrict ? StrictMode : Fragment;
      root = createRoot(document.body.appendChild(document.createElement('div')));
      root.render(
        <Mode>
          <Parent />
        </Mode>,
      );
      await vi.waitFor(() => {
        expect(document.querySelector('input')).not.toBeNull();
      });
      // The effects of the first render run in a later task.
      for (let task = 0; task < 3; task += 1) await nextTask();
      const element = must(document.querySelector('input'));
      expect(shown(element)).toBe(old);
      change(element);
      for (let task = 0; task < 5; task += 1) await nextTask();
      expect(shown(element)).toBe(isForcedBack ? old : changed);
      expect(reports).toEqual([changed]);
    },
  );
});
