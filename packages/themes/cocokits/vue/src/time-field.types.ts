import type { TimeFieldRootProps as BaseTimeFieldRootProps } from '@cocokits/vue/time-field';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TimeFieldOptions = CocokitsThemeConfig['components']['time-field'];

/** The `size` values of the cocokits theme. */
export type TimeFieldSize = TimeFieldOptions['size']['values'][number];

/**
 * Props of the cocokits TimeFieldRoot. It renders the base TimeFieldRoot and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the box and the segments from it. The option resolves as own option, then
 * the size of the `FormField` around it, then `ThemeProvider` override, then config default; `null` removes the
 * attribute. Bind the value with `v-model`; native attributes and listeners fall through to the root.
 *
 * @example
 * <TimeFieldRoot v-model="start" size="lg" aria-label="Start" />
 * @cckPart root
 */
export interface TimeFieldRootProps extends BaseTimeFieldRootProps {
  /**
   * Height, padding and text of the field. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: TimeFieldSize | null | undefined;
}
