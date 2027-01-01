import type { TimePickerRootProps as BaseTimePickerRootProps } from '@cocokits/vue/time-picker';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type TimePickerOptions = CocokitsThemeConfig['components']['time-picker'];

/** The `size` values of the cocokits theme. */
export type TimePickerSize = TimePickerOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type TimePickerIndicator = TimePickerOptions['indicator']['values'][number];

/**
 * Props of the cocokits TimePickerRoot. It renders the base TimePickerRoot and supplies `size` and `indicator` to it,
 * which render `data-size` on the root and `data-indicator` on the list. Each option resolves as own option, then (for
 * `size`) the size of the `FormField` around it, then `ThemeProvider` override, then config default; `null` removes
 * the attribute. Bind the value with `v-model` and the list with `v-model:open`; native attributes and listeners fall
 * through to the root.
 *
 * @example
 * <TimePickerRoot v-model="start" size="lg" aria-label="Start" />
 * @cckPart root
 */
export interface TimePickerRootProps extends BaseTimePickerRootProps {
  /**
   * Height, padding and icon size of the box. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: TimePickerSize | null | undefined;
  /**
   * Mark of the selected time, rendered on the list: a check after the text, or none.
   */
  readonly indicator?: TimePickerIndicator | null | undefined;
}
