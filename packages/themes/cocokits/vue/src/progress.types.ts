import type { ProgressRootProps as BaseProgressRootProps } from '@cocokits/vue/progress';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type ProgressOptions = CocokitsThemeConfig['components']['progress'];

/** The `shape` values of the cocokits theme. */
export type ProgressShape = ProgressOptions['shape']['values'][number];
/** The `size` values of the cocokits theme. */
export type ProgressSize = ProgressOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type ProgressColor = ProgressOptions['color']['values'][number];
/** The `animation` values of the cocokits theme. */
export type ProgressAnimation = ProgressOptions['animation']['values'][number];
/** The `speed` values of the cocokits theme. */
export type ProgressSpeed = ProgressOptions['speed']['values'][number];

/**
 * Props of the cocokits ProgressRoot. It renders the base ProgressRoot and supplies `shape`, `size`, `color`,
 * `animation` and `speed` to it, which render the `data-*` attributes on the five parts. Each option resolves as
 * own option, then `ThemeProvider` override, then config default; `null` removes the attribute.
 *
 * @example
 * <ProgressRoot :value="40" shape="circle" size="lg" color="success" aria-label="Upload">
 *   <ProgressTrack><ProgressIndicator /></ProgressTrack>
 *   <ProgressValue />
 * </ProgressRoot>
 * @cckPart root
 */
export interface ProgressRootProps extends BaseProgressRootProps {
  /**
   * Draws the progress as a bar or as a ring; a ring without a value is a spinner.
   */
  readonly shape?: ProgressShape | null | undefined;
  /**
   * Thickness of the bar, or diameter and thickness of the ring.
   */
  readonly size?: ProgressSize | null | undefined;
  /**
   * Color family of the done part, rendered as `data-cck-color`.
   */
  readonly color?: ProgressColor | null | undefined;
  /**
   * How a progress without a value moves: at one pace, stretching while it moves, or fading in place.
   */
  readonly animation?: ProgressAnimation | null | undefined;
  /**
   * Pace of the movement of a progress without a value.
   */
  readonly speed?: ProgressSpeed | null | undefined;
}
