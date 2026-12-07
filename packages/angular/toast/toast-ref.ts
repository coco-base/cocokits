import { InjectionToken } from '@angular/core';
import { ReplaySubject, Subject, type Observable } from 'rxjs';
import type { CckToastDismiss, CckToastUpdateOptions } from './toast-types';

/**
 * The `data` of the toast. Own content reads it with `inject(CCK_TOAST_DATA)`. Its type is `unknown`, so read it as
 * `inject(CCK_TOAST_DATA) as MyData`.
 * @example
 * readonly file = inject(CCK_TOAST_DATA) as FileInfo;
 */
export const CCK_TOAST_DATA = new InjectionToken<unknown>('CCK_TOAST_DATA');

/** What the service gives its ref. @internal */
export interface CckToastRefHooks {
  readonly dismiss: () => void;
  readonly update: (options: CckToastUpdateOptions) => void;
}

/**
 * The handle of a toast that `CckToast` opened. Own content can inject it. Its Observables complete when the toast has left the page.
 *
 * @example
 * const ref = this.toast.open('Saved', 'Undo');
 * ref.onAction().subscribe(() => this.undo());
 *
 * @typeParam T - The type of the opened component.
 */
export class CckToastRef<T = unknown> {
  /** The id of the toast. It is the base of the ids of its title and description. */
  readonly id: string;

  /** The opened component. It is `null` for `open` and `openFromTemplate`, and after the toast has left. */
  instance: T | null = null;

  private readonly hooks: CckToastRefHooks;
  private readonly opened = new ReplaySubject<void>(1);
  private readonly dismissed = new ReplaySubject<CckToastDismiss>(1);
  private readonly action = new Subject<void>();
  private byAction = false;
  private finished = false;

  /**
   * @param id - The id of the toast.
   * @param hooks - What the service does for `dismiss` and `update`.
   * @internal
   */
  constructor(id: string, hooks: CckToastRefHooks) {
    this.id = id;
    this.hooks = hooks;
  }

  /**
   * Closes the toast. It does nothing once a close has begun.
   * @example
   * this.ref.dismiss();
   */
  dismiss(): void {
    this.hooks.dismiss();
  }

  /**
   * Closes the toast as if its action was pressed: `onAction()` emits and `afterDismissed()` reports `dismissedByAction`.
   * @example
   * this.ref.dismissWithAction();
   */
  dismissWithAction(): void {
    this._action();
    this.hooks.dismiss();
  }

  /**
   * Changes an open toast. A field you leave out stays.
   *
   * @remarks A `duration` restarts the timer. It does nothing after the toast has closed.
   * @param options - The fields to change.
   * @example
   * this.ref.update({ message: 'Uploading 2 of 3' });
   */
  update(options: CckToastUpdateOptions): void {
    this.hooks.update(options);
  }

  /**
   * Emits once, when the toast has rendered, then completes.
   * @example
   * ref.afterOpened().subscribe(() => console.log('shown'));
   */
  afterOpened(): Observable<void> {
    return this.opened;
  }

  /**
   * Emits once, when the toast has left the page after its exit animation, then completes.
   * @example
   * ref.afterDismissed().subscribe(({ dismissedByAction }) => console.log(dismissedByAction));
   */
  afterDismissed(): Observable<CckToastDismiss> {
    return this.dismissed;
  }

  /**
   * Emits each time the action runs, by a press or by `dismissWithAction()`. It completes with `afterDismissed()`.
   * @example
   * ref.onAction().subscribe(() => this.undo());
   */
  onAction(): Observable<void> {
    return this.action;
  }

  /** The action ran: remembers it and emits. @internal */
  _action(): void {
    if (this.finished) return;
    this.byAction = true;
    this.action.next();
  }

  /** The toast has rendered. @internal */
  _opened(): void {
    if (this.finished) return;
    this.opened.next();
    this.opened.complete();
  }

  /** The toast has left the page. Calling it again does nothing. @internal */
  _dismissed(): void {
    if (this.finished) return;
    this.finished = true;
    this.instance = null;
    this.dismissed.next({ dismissedByAction: this.byAction });
    this.dismissed.complete();
    this.action.complete();
    this.opened.complete();
  }
}
