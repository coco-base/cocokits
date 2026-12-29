import { showModalDialog } from './show-modal-dialog';

/** Options of {@link showDialog}. */
export interface ShowDialogOptions {
  /** Whether the dialog opens modal, with `showModalDialog`. */
  readonly modal: boolean;
  /**
   * Where the focus goes once the dialog is open. For `undefined`, `true` and `'first-tabbable'` the browser places
   * it. For any other value the browser focuses the dialog itself, and the caller moves the focus.
   */
  readonly autoFocus?: string | boolean | undefined;
  /** Whether a modal dialog goes back below the dialogs that opened after it. */
  readonly keepOrder?: boolean | undefined;
}

/**
 * Opens a `<dialog>`, modal or not. The browser focuses a control while it opens a dialog. When the focus then moves
 * on, that control counts as left: a required field shows its error before the user did anything. So with an
 * `autoFocus` that is not the first control, the content is `inert` for the call.
 *
 * @param dialog - The closed `<dialog>`.
 * @param options - How it opens and where the focus goes.
 * @example
 * const dialog = document.querySelector('dialog')!;
 * showDialog(dialog, { modal: true, autoFocus: 'dialog' });
 * @internal
 */
export function showDialog(dialog: HTMLDialogElement, { modal, autoFocus, keepOrder }: ShowDialogOptions): void {
  const native = autoFocus === undefined || autoFocus === true || autoFocus === 'first-tabbable';
  const content = native ? [] : [...dialog.children].filter((child) => !child.hasAttribute('inert'));
  const toggle = (): void => {
    content.forEach((child) => child.toggleAttribute('inert'));
  };
  toggle();
  try {
    if (modal) showModalDialog(dialog, { keepOrder });
    else dialog.show();
  } finally {
    toggle();
  }
}
