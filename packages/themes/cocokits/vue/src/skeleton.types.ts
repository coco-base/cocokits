import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SkeletonOptions = CocokitsThemeConfig['components']['skeleton'];

/** The `shape` values of the cocokits theme. */
export type SkeletonShape = SkeletonOptions['shape']['values'][number];
/** The `animation` values of the cocokits theme. */
export type SkeletonAnimation = SkeletonOptions['animation']['values'][number];

/**
 * Props of the cocokits Skeleton. It renders a fixed `<span>` and supplies `shape` and `animation` to it. Each
 * option resolves as own option, then `ThemeProvider` override, then config default; `null` removes the
 * attribute. The size is yours: give it a class with a width and a height. It is always `aria-hidden`, so mark
 * the loading region with `aria-busy` on your own container.
 *
 * @example
 * <Skeleton shape="circle" class="avatar-size" />
 * @cckPart root
 */
export interface SkeletonProps {
  /**
   * The outline of the placeholder: a line of text, a block or a circle.
   */
  readonly shape?: SkeletonShape | null | undefined;
  /**
   * How the placeholder moves while it waits: it fades, a light band crosses it, or it stays still.
   */
  readonly animation?: SkeletonAnimation | null | undefined;
}
