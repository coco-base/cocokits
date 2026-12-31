import type { ViewContainerRef } from '@angular/core';
import type { ToastPriority, ToastType } from '@cocokits/machines/toast';

/** What `afterDismissed()` of a `CckToastRef` emits. */
export interface CckToastDismiss {
  /** `true` when the toast closed because its action ran, by a press or by `dismissWithAction()`. */
  readonly dismissedByAction: boolean;
}

/**
 * The options of one toast, for `CckToast.open`, `openFromComponent` and `openFromTemplate`. The `duration` wins
 * over the `duration` of the Toast config.
 *
 * @typeParam D - The type of `data`.
 */
export interface CckToastOptions<D = unknown> {
  /** The id of the toast. An id that is open updates that toast in place and returns its ref. @defaultValue generated */
  readonly id?: string | undefined;
  /** The short name of the message. Without it the description names the toast. An empty title is left out. */
  readonly title?: string | undefined;
  /** The registered name of an icon shown before the text. It is hidden from screen readers. */
  readonly icon?: string | undefined;
  /** The kind of message; the theme draws one look per value. */
  readonly type?: ToastType | undefined;
  /** How long the toast stays, in milliseconds. `0` keeps it until it is closed. A number below 0 works like `0`. @defaultValue the Toast config */
  readonly duration?: number | undefined;
  /** `'high'` is read at once by a screen reader; `'low'` waits until it is idle. @defaultValue 'low' */
  readonly priority?: ToastPriority | undefined;
  /** What the action does, said in a sentence. A screen reader reads it with the message. Leave it out when the page offers the action elsewhere. */
  readonly actionAltText?: string | undefined;
  /** The value that own content reads with `CCK_TOAST_DATA`, and a template gets as `$implicit`. */
  readonly data?: D | undefined;
  /** The place of the opened view in the change detection tree. When not set, the view belongs to the application. */
  readonly viewContainerRef?: ViewContainerRef | undefined;
}

/** What `CckToastRef.update` takes. A field you leave out stays. */
export interface CckToastUpdateOptions<D = unknown> {
  /** The text of the toast: its description. */
  readonly message?: string | undefined;
  /** The label of the action button. */
  readonly action?: string | undefined;
  /** The short name of the message. An empty title is left out. */
  readonly title?: string | undefined;
  /** The registered name of the icon. */
  readonly icon?: string | undefined;
  /** The kind of message. */
  readonly type?: ToastType | undefined;
  /** How long the toast stays, in milliseconds; it restarts the timer. `0` keeps it until it is closed. A number below 0 works like `0`. */
  readonly duration?: number | undefined;
  /** How urgent the message is for a screen reader. */
  readonly priority?: ToastPriority | undefined;
  /** What the action does, said in a sentence. */
  readonly actionAltText?: string | undefined;
  /** The value of the toast. */
  readonly data?: D | undefined;
}
