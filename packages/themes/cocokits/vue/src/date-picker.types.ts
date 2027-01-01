import type {
  DatePickerRootProps as BaseDatePickerRootProps,
  DateRangePickerRootProps as BaseDateRangePickerRootProps,
} from '@cocokits/vue/date-picker';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type DatePickerOptions = CocokitsThemeConfig['components']['date-picker'];

/** The `size` values of the cocokits theme. */
export type DatePickerSize = DatePickerOptions['size']['values'][number];

/** The `size` prop that both themed roots add to the props of the base root. */
interface DatePickerSizeProp {
  /**
   * Height, padding and icon size of the picker. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: DatePickerSize | null | undefined;
}

/**
 * Props of the cocokits DatePickerRoot. It renders the base DatePickerRoot and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the box, the segments and the trigger from it. The option resolves as own
 * option, then the size of the `FormField` around it, then `ThemeProvider` override, then config default; `null`
 * removes the attribute. The theme also names the icon of the trigger (`calendar`); a `DatePickerTriggerIcon` with
 * content wins. Bind the day with `v-model`; native attributes and listeners fall through to the root.
 *
 * @example
 * <DatePickerRoot v-model="birthday" size="lg" aria-label="Birthday" />
 * @cckPart root
 */
export interface DatePickerRootProps extends BaseDatePickerRootProps, DatePickerSizeProp {}

/**
 * Props of the cocokits DateRangePickerRoot. It works as the DatePickerRoot, with two fields: `size` renders
 * `data-size` on the root, and the theme sizes the box, the segments and the trigger from it. Bind the range with
 * `v-model`.
 *
 * @example
 * <DateRangePickerRoot v-model="trip" size="lg" aria-label="Trip dates" />
 * @cckPart root
 */
export interface DateRangePickerRootProps extends BaseDateRangePickerRootProps, DatePickerSizeProp {}
