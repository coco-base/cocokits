import { InjectionToken, inject, type Signal, type WritableSignal } from '@angular/core';
import type { ThemeAttrsSignal } from '@cocokits/angular-core';
import type { ToastEvent, ToastLabels, ToastObject, ToastParts, toastAnatomy } from '@cocokits/machines/toast';
import type { CckToastRef } from './toast-ref';

/** What the viewport and the toasts of one stack read from their service. @internal */
export interface CckToastStack {
  /** The built-in texts, the config merged over the defaults. */
  readonly labels: Signal<ToastLabels>;
  /** The keys of the hotkey; they are written in the label of the viewport. */
  readonly hotkey: Signal<readonly string[]>;
  /** Sends an event of a part to the store. */
  readonly send: (id: string, event: ToastEvent) => void;
}

/** The stack of the service that made a viewport or a toast. @internal */
export const CCK_TOAST_STACK = new InjectionToken<CckToastStack>('CCK_TOAST_STACK');

/** What the service tells a toast root when it makes it. @internal */
export interface CckToastEntry {
  /** The ref of the toast. */
  readonly ref: CckToastRef;
  /** `true` for own content: the root then draws no default layout. */
  readonly custom: boolean;
}

/** The entry the root of one toast is made for. @internal */
export const CCK_TOAST_ENTRY = new InjectionToken<CckToastEntry>('CCK_TOAST_ENTRY');

/** What the parts of one toast read from its root. @internal */
export interface CckToastContext {
  /** The props of every part. */
  readonly _parts: Signal<ToastParts>;
  /** The theme attributes of every part. */
  readonly _theme: ThemeAttrsSignal<typeof toastAnatomy>;
  /** The ref of the toast; the action reports through it. */
  readonly _ref: CckToastRef;
  /** The toast as the store lists it. */
  readonly _toast: Signal<ToastObject>;
  /** How many titles are mounted; the root is named by the title. */
  readonly _titles: WritableSignal<number>;
  /** How many descriptions are mounted. */
  readonly _descriptions: WritableSignal<number>;
}

/** The root of the toast a part sits in. @internal */
export const CCK_TOAST_CONTEXT = new InjectionToken<CckToastContext>('CCK_TOAST_CONTEXT');

/**
 * Finds the toast a part is in, or throws a clear error.
 *
 * @param part - The name of the part, for the message.
 * @returns The context of the toast.
 * @internal
 */
export function injectCckToastContext(part: string): CckToastContext {
  const context = inject(CCK_TOAST_CONTEXT, { optional: true });
  if (!context) {
    throw new Error(
      `CocoKits: <${part}> must be placed inside a toast that CckToast opened (open, openFromComponent or openFromTemplate).`,
    );
  }
  return context;
}
