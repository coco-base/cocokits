import type { DialogRootProps } from './dialog.types';

/**
 * The config of the Dialog: the defaults that every Dialog below a provider takes for the props it does not set. The
 * keys are props of `Dialog.Root` and mean the same there.
 */
export type DialogConfig = Pick<
  DialogRootProps,
  | 'modal'
  | 'disableClose'
  | 'closePredicate'
  | 'closeOnNavigation'
  | 'role'
  | 'autoFocus'
  | 'restoreFocus'
  | 'width'
  | 'height'
  | 'minWidth'
  | 'minHeight'
  | 'maxWidth'
  | 'maxHeight'
>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Dialog, as the app-wide `dialog` key. */
    readonly dialog?: DialogConfig | undefined;
  }
}
