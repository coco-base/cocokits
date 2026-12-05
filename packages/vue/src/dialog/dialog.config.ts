import { createComponentConfig } from '@cocokits/vue-core';
import type { DialogLength, DialogRole } from '@cocokits/machines/dialog';
import type { DialogAutoFocus, DialogCloseDetails, DialogCloseOnNavigation, DialogRestoreFocus } from './dialog.types';

/**
 * The defaults of every Dialog below the provider. A prop of the `DialogRoot` wins over it, and it wins over the
 * app-wide `dialog` key. A function such as `closePredicate` is replaced as a whole, never merged.
 */
export interface DialogConfig {
  /**
   * Whether the dialog is modal.
   *
   * @defaultValue true
   */
  readonly modal?: boolean | undefined;
  /**
   * Whether Escape and a press on the backdrop leave the dialog open.
   *
   * @defaultValue false
   */
  readonly disableClose?: boolean | undefined;
  /**
   * A function that decides whether a close that the dialog starts happens. Return `false` to keep it open.
   */
  readonly closePredicate?: ((details: DialogCloseDetails) => boolean) | undefined;
  /**
   * When the dialog closes because the location changes.
   *
   * @defaultValue true
   */
  readonly closeOnNavigation?: DialogCloseOnNavigation | undefined;
  /**
   * The role of the dialog. Only `'alertdialog'` is written, because the native `<dialog>` has the role `dialog`.
   */
  readonly role?: DialogRole | undefined;
  /**
   * Which element gets the focus when the dialog opens.
   *
   * @defaultValue 'first-tabbable'
   */
  readonly autoFocus?: DialogAutoFocus | undefined;
  /**
   * Where the focus goes when the dialog closes.
   *
   * @defaultValue true
   */
  readonly restoreFocus?: DialogRestoreFocus | undefined;
  /** The width of the content. A number is px; a string is a CSS length. When not set, the theme decides. */
  readonly width?: DialogLength | undefined;
  /** The height of the content. A number is px; a string is a CSS length. When not set, the theme decides. */
  readonly height?: DialogLength | undefined;
  /** The smallest width of the content. When not set, the theme decides. */
  readonly minWidth?: DialogLength | undefined;
  /** The smallest height of the content. When not set, the theme decides. */
  readonly minHeight?: DialogLength | undefined;
  /** The largest width of the content. When not set, the theme decides. */
  readonly maxWidth?: DialogLength | undefined;
  /** The largest height of the content. When not set, the theme decides. */
  readonly maxHeight?: DialogLength | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Dialog. */
    readonly dialog?: DialogConfig | undefined;
  }
}

const DEFAULTS: DialogConfig = {
  modal: true,
  disableClose: false,
  closeOnNavigation: true,
  autoFocus: 'first-tabbable',
  restoreFocus: true,
};

const dialog = createComponentConfig('dialog', DEFAULTS);

/**
 * Sets the defaults of every Dialog below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Dialogs).
 * @example
 * provideDialogConfig({ closeOnNavigation: false });
 */
export const provideDialogConfig = dialog.provideConfig;

/**
 * Resolves the config of one Dialog: its own values, the providers, the app-wide `dialog` key, the defaults.
 *
 * @internal
 */
export const useDialogConfig = dialog.useConfig;
