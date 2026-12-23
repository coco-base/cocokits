import { Component, ViewEncapsulation, computed, forwardRef, inject, input, signal } from '@angular/core';
import { themeAttrs } from '@cocokits/angular-core';
import { getToastProps, toastAnatomy, type ToastObject } from '@cocokits/machines/toast';
import { CckToastAction } from './toast-action';
import { CckToastClose } from './toast-close';
import { CCK_TOAST_CONTEXT, CCK_TOAST_ENTRY, CCK_TOAST_STACK, type CckToastContext } from './toast-context';
import { CckToastDescription } from './toast-description';
import { CckToastIcon } from './toast-icon';
import { CckToastTitle } from './toast-title';

/**
 * One toast: a non-modal `dialog` that never takes focus when it appears. The service makes it. Without own content
 * it draws the icon (when the toast has an `icon`), the title, the description, the action and the close button.
 * @internal
 */
@Component({
  selector: 'cck-toast',
  exportAs: 'cckToast',
  encapsulation: ViewEncapsulation.None,
  imports: [CckToastIcon, CckToastTitle, CckToastDescription, CckToastAction, CckToastClose],
  providers: [{ provide: CCK_TOAST_CONTEXT, useExisting: forwardRef(() => CckToastRoot) }],
  host: {
    '[class]': 'props().class',
    '[attr.role]': 'props().role',
    '[attr.aria-modal]': 'props()["aria-modal"]',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-describedby]': 'props()["aria-describedby"]',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[attr.inert]': 'props().inert ? "" : null',
    '[attr.data-state]': 'props()["data-state"]',
    '[attr.data-type]': 'props()["data-type"]',
    '[attr.data-limited]': 'props()["data-limited"]',
    '(keydown)': 'props().onKeyDown($event)',
  },
  template: `
    @if (!custom) {
      @if (toast().icon) {
        <cck-toast-icon />
      }
      @if (toast().title !== undefined) {
        <cck-toast-title>{{ toast().title }}</cck-toast-title>
      }
      @if (toast().description) {
        <cck-toast-description>{{ toast().description }}</cck-toast-description>
      }
      @if (toast().actionProps; as action) {
        <button cckToastAction>{{ action.label }}</button>
      }
      <button cckToastClose></button>
    }
  `,
})
export class CckToastRoot implements CckToastContext {
  /** The toast as the store lists it. The service sets it after every change. */
  readonly toast = input.required<ToastObject>();

  private readonly stack = inject(CCK_TOAST_STACK);
  private readonly entry = inject(CCK_TOAST_ENTRY);
  protected readonly custom = this.entry.custom;

  readonly _ref = this.entry.ref;

  readonly _toast = this.toast;
  readonly _titles = signal(0);
  readonly _descriptions = signal(0);
  readonly _theme = themeAttrs(toastAnatomy);
  readonly _parts = computed(() =>
    getToastProps(
      {
        toast: this.toast(),
        hotkey: this.stack.hotkey(),
        labels: this.stack.labels(),
        hasTitle: this._titles() > 0,
        hasDescription: this._descriptions() > 0,
      },
      (event) => {
        this.stack.send(this.toast().id, event);
      },
    ),
  );
  protected readonly props = computed(() => this._parts().root);
}
