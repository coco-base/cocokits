import type {
  DialogContentEmits as BaseDialogContentEmits,
  DialogContentProps as BaseDialogContentProps,
  DialogRootProps as BaseDialogRootProps,
} from '@cocokits/vue/dialog';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type DialogOptions = CocokitsThemeConfig['components']['dialog'];

/** The `size` values of the cocokits theme. */
export type DialogSize = DialogOptions['size']['values'][number];

/** The `placement` values of the cocokits theme. */
export type DialogPlacement = DialogOptions['placement']['values'][number];

/**
 * Props of the cocokits DialogRoot. It renders the base DialogRoot and keeps `size`, `placement`, `headerDivider` and
 * `footerDivider` for its `DialogContent`, which gives them to the window, the header and the footer. The root renders
 * no element and no attribute itself. Each option resolves as the prop of the root, then the `ThemeProvider`
 * override, then the config default; `null` removes the attribute. Bind the
 * open state with `v-model:open`.
 *
 * @example
 * <DialogRoot size="lg" placement="end" header-divider>
 *   <DialogTrigger>Open</DialogTrigger>
 *   <DialogContent><DialogTitle>Delete project</DialogTitle></DialogContent>
 * </DialogRoot>
 * @cckPart root
 */
export interface DialogRootProps extends BaseDialogRootProps {
  /**
   * Width, padding and gap of the window, drawn on the content. The `DialogContent` of this dialog reads it.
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

/**
 * Props of the cocokits DialogContent. It renders the base DialogContent and draws the window, the header and the footer, from the options of its `DialogRoot`. It has no option of its own.
 *
 * @example
 * <DialogContent><DialogTitle>Delete project</DialogTitle></DialogContent>
 * @cckPart content
 */
export type DialogContentProps = BaseDialogContentProps;

/** Events of the cocokits DialogContent: the events of the base DialogContent. */
export type DialogContentEmits = BaseDialogContentEmits;
