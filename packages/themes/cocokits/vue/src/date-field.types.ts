import type { DateFieldRootProps as BaseDateFieldRootProps } from '@cocokits/vue/date-field';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type DateFieldOptions = CocokitsThemeConfig['components']['date-field'];

/** The `size` values of the cocokits theme. */
export type DateFieldSize = DateFieldOptions['size']['values'][number];

/**
 * Props of the cocokits DateFieldRoot. It renders the base DateFieldRoot and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the box and the segments from it. The option resolves as own option, then
 * the size of the `FormField` around it, then `ThemeProvider` override, then config default; `null` removes the
 * attribute. Bind the value with `v-model`; native attributes and listeners fall through to the root.
 *
 * @example
 * <DateFieldRoot v-model="birthday" size="lg" aria-label="Birthday" />
 * @cckPart root
 */
export interface DateFieldRootProps extends BaseDateFieldRootProps {
  /**
   * Height, padding and text of the field. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: DateFieldSize | null | undefined;
}
