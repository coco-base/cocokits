import { act } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { vi } from 'vitest';
import { Toast, type ToastAddOptions } from '../index';

/** jsdom has no top layer: the portal host and the layer call `showPopover` and `hidePopover`. */
export function stubPopover(): void {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    this.style.display = 'none';
  };
}

/** Renders one button that adds a toast with `options`; read `toast.add` from `useToastManager`. */
export function AddButton({
  options,
  label = 'Add',
}: {
  readonly options: ToastAddOptions;
  readonly label?: string;
}): ReactElement {
  const manager = Toast.useToastManager();
  return (
    <button
      type="button"
      onClick={() => {
        manager.add(options);
      }}
    >
      {label}
    </button>
  );
}

/** A Provider with a Viewport (default layout) and one Add button. */
export function Example({
  options = { title: 'Saved', description: 'Your changes are saved.' },
  children,
  limit,
  duration,
}: {
  readonly options?: ToastAddOptions;
  readonly children?: ReactNode;
  readonly limit?: number;
  readonly duration?: number;
}): ReactElement {
  return (
    <Toast.Provider limit={limit} duration={duration}>
      <AddButton options={options} />
      <Toast.Viewport>{children}</Toast.Viewport>
    </Toast.Provider>
  );
}

/** Runs pending timers and effects inside `act`. */
export async function advance(ms: number): Promise<void> {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

export const toastElements = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('.cck-toast')];

/** The first element that matches, or an error that names the selector. */
export function find(selector: string, root: ParentNode = document): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`no element for ${selector}`);
  return element;
}
