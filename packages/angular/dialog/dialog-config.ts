import {
  InjectionToken,
  type Binding,
  type Injector,
  type Provider,
  type Signal,
  type ViewContainerRef,
} from '@angular/core';
import { provideComponentConfig, type Direction } from '@cocokits/angular-core';
import type { DialogLength } from '@cocokits/machines/dialog';

/**
 * Which element gets the focus when a dialog opens. Any other string is a selector, and the first element that matches it gets the focus.
 * @cckValue 'first-tabbable' - The first element with `autofocus`, or else the first element that Tab reaches, or else the dialog.
 * @cckValue 'dialog' - The dialog itself.
 * @cckValue 'first-heading' - The first heading in the dialog.
 * @cckValue true - The same as `'first-tabbable'`.
 * @cckValue false - The same as `'dialog'`.
 */
export type CckDialogAutoFocus = 'dialog' | 'first-tabbable' | 'first-heading' | (string & {}) | boolean;

/**
 * Where the focus goes when a dialog closes. A string is a selector, and an element gets the focus itself.
 * @cckValue true - The element that had the focus when the dialog opened.
 * @cckValue false - The focus does not move.
 */
export type CckDialogRestoreFocus = boolean | string | HTMLElement;

/**
 * The role of the `<dialog>`.
 * @cckValue 'dialog' - A dialog. The native `<dialog>` has this role already.
 * @cckValue 'alertdialog' - A dialog with an urgent message that needs an answer. It also needs a description.
 */
export type CckDialogRole = 'dialog' | 'alertdialog';

/**
 * The options of a dialog: the behavior and the accessibility. The look, like the size and the place, belongs to the theme.
 *
 * The values of a new `CckDialogConfig` are the built-in defaults. `CckDialog.open` merges your config over the
 * Dialog config of the providers (`provideCckDialogConfig()`, `CCK_DIALOG_CONFIG` or the `dialog` key of `provideCckConfig()`),
 * and a key you leave out, or set to `undefined`, takes the value of the providers or the built-in default.
 * A dialog in a template (`cckDialogTriggerFor` or `ng-template cckDialog`) reads the same providers for the keys it
 * has as inputs (`id`, `panelClass`, `data`, the aria keys and the bindings belong to `open()`), and an input you write wins.
 *
 * @example
 * this.dialog.open(ConfirmDialog, { data: project, ariaLabel: 'Delete project', autoFocus: 'dialog' });
 * @typeParam D - The type of `data`.
 */
export class CckDialogConfig<D = unknown> {
  /** The place of the opened view in the change detection tree. When not set, the view belongs to the application. */
  viewContainerRef?: ViewContainerRef | undefined;

  /**
   * The parent injector of the opened view. When not set, the injector of `viewContainerRef` is used, or else the injector of the service.
   * @remarks It cannot replace `CckDialogRef`, `CCK_DIALOG_DATA` or the own providers of the dialog.
   */
  injector?: Injector | undefined;

  /** The `id` of the dialog. When not set, the dialog gets a generated id. */
  id?: string | undefined;

  /** The role of the `<dialog>`. Only `'alertdialog'` is written, because a native dialog has the role `dialog` already. */
  role?: CckDialogRole | undefined = 'dialog';

  /**
   * Whether Escape and a press on the backdrop leave the dialog open. The `disableClose` of the ref starts with this value and can change while the dialog is open.
   * @remarks Without Escape, a keyboard user can leave only with the controls inside the dialog. Keep a close button.
   */
  disableClose?: boolean | undefined = false;

  /**
   * A function that decides whether a close happens. Return `false` to keep the dialog open. When not set, every close happens.
   * @remarks It runs once for each close that the user or your code asks for. That is Escape, the backdrop, `[cckDialogClose]`, `<form method="dialog">`, `ref.close()` and `closeAll()`. It never runs for a close on navigation.
   *
   * @param result - The result the close would give.
   * @param config - This config.
   * @param componentInstance - The opened component, `null` for a template.
   */
  closePredicate?: ((result: unknown, config: CckDialogConfig<D>, componentInstance: unknown) => boolean) | undefined;

  /**
   * Whether the dialog is modal. A modal dialog has a backdrop, makes the rest of the page inert and stops the page from scrolling.
   * @remarks A dialog that is not modal opens as a native non-modal `<dialog>`. It has no backdrop and no `aria-modal`, and the page stays usable. It closes on Escape, on a press outside and when the focus moves outside it.
   * @defaultValue true
   */
  modal?: boolean | undefined = true;

  /** The width of the dialog. A number is px, a string is any CSS length such as `'40rem'` or `'90vw'`. The size members are the one inline style a part writes. */
  width?: DialogLength | undefined;

  /** The height of the dialog. A number is px, a string is any CSS length. */
  height?: DialogLength | undefined;

  /** The smallest width of the dialog. A number is px, a string is any CSS length. */
  minWidth?: DialogLength | undefined;

  /** The smallest height of the dialog. A number is px, a string is any CSS length. */
  minHeight?: DialogLength | undefined;

  /** The largest width of the dialog. A number is px, a string is any CSS length. */
  maxWidth?: DialogLength | undefined;

  /** The largest height of the dialog. A number is px, a string is any CSS length. */
  maxHeight?: DialogLength | undefined;

  /** One class or a list of classes added to the `<dialog>`. When not set, no class is added. */
  panelClass?: string | readonly string[] | undefined;

  /** The data for the opened view. A component reads it with `inject(CCK_DIALOG_DATA)`, and a template gets it as its `$implicit` value. `null` means the view gets no data. */
  data?: D | null | undefined = null;

  /** The text direction of the content of the dialog. It wins over the direction of the parent injector. When not set, the content takes the direction of the parent injector. */
  direction?: Direction | undefined;

  /** The ids of the elements that describe the dialog. They are added to the id of the `cck-dialog-description`. With `null`, only the `cck-dialog-description` describes the dialog. */
  ariaDescribedBy?: string | null | undefined = null;

  /**
   * The ids of the elements that name the dialog. They are added to the id of the `cckDialogTitle`. With `ariaLabel`, they do nothing.
   * @remarks With `null`, only the title names the dialog.
   */
  ariaLabelledBy?: string | null | undefined = null;

  /** The accessible name of the dialog. With it, the dialog has no `aria-labelledby`, and the title does not name it. With `null`, `ariaLabelledBy` and the title name the dialog. */
  ariaLabel?: string | null | undefined = null;

  /** Whether the dialog gets `aria-modal="true"`. A native modal dialog is modal already. */
  ariaModal?: boolean | undefined = false;

  /**
   * Which element gets the focus when the dialog opens.
   */
  autoFocus?: CckDialogAutoFocus | undefined = 'first-tabbable';

  /**
   * Where the focus goes when the dialog closes. It moves only when the focus is still inside the dialog or on the page body.
   */
  restoreFocus?: CckDialogRestoreFocus | undefined = true;

  /**
   * When the dialog closes because the location changes. A close on navigation skips `disableClose` and `closePredicate`.
   * @cckValue true - The same as `'pop-state'`.
   * @cckValue 'pop-state' - The dialog closes when the user goes back or forward in the history, or the hash changes.
   * @cckValue 'url-change' - The dialog closes on any change of the URL that `Location` reports.
   * @cckValue false - The dialog never closes on navigation.
   */
  closeOnNavigation?: boolean | 'pop-state' | 'url-change' | undefined = true;

  /** The `inputBinding`, `outputBinding` and `twoWayBinding` for the opened component. A template ignores them. When not set, the component gets no bindings. */
  bindings?: Binding[] | undefined;
}

declare module '@cocokits/angular-core' {
  interface CckGlobalConfig {
    /** The defaults of every Dialog, in a template or from `CckDialog.open`, app-wide. */
    dialog?: CckDialogConfig | undefined;
  }
}

/**
 * The defaults of every Dialog, in a template or from `CckDialog.open`. The inputs of a template dialog and the config of each call are merged over it.
 *
 * @remarks A raw `useValue` is the whole config of this level; use `provideCckDialogConfig()` to merge with the config above. A key it leaves out keeps its built-in default.
 *
 * @example
 * providers: [{ provide: CCK_DIALOG_CONFIG, useValue: { disableClose: true } }]
 */
export const CCK_DIALOG_CONFIG: InjectionToken<CckDialogConfig | Signal<CckDialogConfig>> = new InjectionToken<
  CckDialogConfig | Signal<CckDialogConfig>
>('CCK_DIALOG_CONFIG');

/**
 * Gives the defaults to every Dialog below it, in a template or from `CckDialog.open`. It merges key by key over the config of a provider above.
 * Give one key and the others keep their built-in defaults. Provide it where `CckDialog` is provided, in the app config for the root service.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider.
 * @example
 * providers: [provideCckDialogConfig({ disableClose: true })]
 */
export function provideCckDialogConfig(config: CckDialogConfig | Signal<CckDialogConfig>): Provider {
  return provideComponentConfig(CCK_DIALOG_CONFIG, config);
}
