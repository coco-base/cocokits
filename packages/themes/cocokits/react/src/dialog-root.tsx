'use client';

import { useMemo, type ReactElement } from 'react';
import { Dialog as BaseDialog, type DialogRootProps as BaseDialogRootProps } from '@cocokits/react/dialog';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { DialogThemeContext } from './theme-contexts';

type DialogOptions = CocokitsThemeConfig['components']['dialog'];

/** The `size` values of the cocokits theme. */
export type DialogSize = DialogOptions['size']['values'][number];

/** The `placement` values of the cocokits theme. */
export type DialogPlacement = DialogOptions['placement']['values'][number];

/** Props of the themed {@link Dialog.Root}: the base props plus the cocokits theme options. */
export interface DialogRootProps extends BaseDialogRootProps {
  /**
   * Width, padding and gap of the window, drawn on the content. The `Dialog.Content` of this dialog reads it.
   * @remarks `full` covers the whole viewport.
   */
  readonly size?: DialogSize | null | undefined;
  /**
   * Where the window sits: the middle of the viewport, or docked to one edge as a side panel. Drawn on the content.
   *
   * @cckSemantic dialog.placement
   */
  readonly placement?: DialogPlacement | null | undefined;
  /**
   * A line below the header. Drawn on the header.
   *
   * @cckSemantic dialog.headerDivider
   */
  readonly headerDivider?: boolean | null | undefined;
  /**
   * A line above the footer. Drawn on the footer.
   *
   * @cckSemantic dialog.footerDivider
   */
  readonly footerDivider?: boolean | null | undefined;
}

function ThemedDialogRoot({ size, placement, headerDivider, footerDivider, ...props }: DialogRootProps): ReactElement {
  const parent = useMemo(
    () => ({ size, placement, headerDivider, footerDivider }),
    [size, placement, headerDivider, footerDivider],
  );
  return (
    <DialogThemeContext value={parent}>
      <BaseDialog.Root {...props} />
    </DialogThemeContext>
  );
}

/** The themed {@link Dialog.Root} component and its `displayName`. */
export interface DialogRootComponent {
  (props: DialogRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Dialog root. It renders the base root and keeps `size`, `placement`, `headerDivider` and
 * `footerDivider` for its `Dialog.Content`, which gives them to the window, the header and the footer. It renders no
 * element and no attribute itself. Each option resolves in order: the prop, then the `ThemeProvider` override, then
 * the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Dialog.Root size="lg" placement="end" headerDivider>
 *   <Dialog.Trigger>Open</Dialog.Trigger>
 *   <Dialog.Content><Dialog.Title>Delete project</Dialog.Title></Dialog.Content>
 * </Dialog.Root>
 * @cckPart root
 */
export const DialogRoot: DialogRootComponent = Object.assign(ThemedDialogRoot, { displayName: 'Dialog.Root' });
