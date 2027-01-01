'use client';

import { useContext, type ReactElement } from 'react';
import {
  DatePicker as BaseDatePicker,
  DateRangePicker as BaseDateRangePicker,
  type DatePickerRootProps as BaseDatePickerRootProps,
  type DateRangePickerRootProps as BaseDateRangePickerRootProps,
} from '@cocokits/react/date-picker';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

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

/** Props of the themed {@link DatePicker.Root}: the base props plus the cocokits `size`. */
export interface DatePickerRootProps extends BaseDatePickerRootProps, DatePickerSizeProp {}

/** Props of the themed {@link DateRangePicker.Root}: the base props plus the cocokits `size`. */
export interface DateRangePickerRootProps extends BaseDateRangePickerRootProps, DatePickerSizeProp {}

/** The size the picker renders: its own, else the one of the `FormField` around it. */
function useDatePickerSize(size: DatePickerSize | null | undefined): DatePickerSize | null | undefined {
  const field = useContext(FormFieldThemeContext);
  return resolveInheritedValue(size, field.size);
}

function ThemedDatePickerRoot({ size, ...props }: DatePickerRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="date-picker" options={{ size: useDatePickerSize(size) }}>
      <BaseDatePicker.Root {...props} />
    </ThemeOptionsProvider>
  );
}

function ThemedDateRangePickerRoot({ size, ...props }: DateRangePickerRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="date-picker" options={{ size: useDatePickerSize(size) }}>
      <BaseDateRangePicker.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link DatePicker.Root} component and its `displayName`. */
export interface DatePickerRootComponent {
  (props: DatePickerRootProps): ReactElement;
  displayName: string;
}

/** The themed {@link DateRangePicker.Root} component and its `displayName`. */
export interface DateRangePickerRootComponent {
  (props: DateRangePickerRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Date picker root. It renders the base Date picker root and supplies `size` to it, which renders
 * `data-size` on the root; the theme sizes the box, the segments and the trigger from it. The option resolves in
 * order: the prop, then the size of the `FormField` around it, then the `ThemeProvider` override, then the config
 * default; `null` removes the attribute. The theme also names the icon of the trigger (`calendar`); a `TriggerIcon`
 * with children wins. The theme needs a `ThemeProvider`.
 *
 * @example
 * <DatePicker.Root size="lg" aria-label="Birthday" defaultValue="2026-12-05" />
 * @cckPart root
 */
export const DatePickerRoot: DatePickerRootComponent = Object.assign(ThemedDatePickerRoot, {
  displayName: 'DatePicker.Root',
});

/**
 * The cocokits Date range picker root. It works as the {@link DatePickerRoot}, with two fields: `size` renders
 * `data-size` on the root, and the theme sizes the box, the segments and the trigger from it.
 *
 * @example
 * <DateRangePicker.Root size="lg" aria-label="Trip dates" />
 * @cckPart root
 */
export const DateRangePickerRoot: DateRangePickerRootComponent = Object.assign(ThemedDateRangePickerRoot, {
  displayName: 'DateRangePicker.Root',
});

/** The cocokits {@link DatePicker} parts: the themed `Root` and the base parts. */
type DatePickerNamespace = Omit<typeof BaseDatePicker, 'Root'> & { readonly Root: DatePickerRootComponent };
/** The cocokits {@link DateRangePicker} parts: the themed `Root` and the base parts. */
type DateRangePickerNamespace = Omit<typeof BaseDateRangePicker, 'Root'> & {
  readonly Root: DateRangePickerRootComponent;
};

/**
 * The cocokits Date picker as a namespace: the themed `DatePicker.Root` (it takes `size`) and the base `Field`,
 * `Segment`, `Separator`, `Trigger`, `TriggerIcon`, `Content` and `Calendar`, which the theme styles through the
 * options of the root.
 */
export const DatePicker: DatePickerNamespace = {
  Root: DatePickerRoot,
  Field: BaseDatePicker.Field,
  Segment: BaseDatePicker.Segment,
  Separator: BaseDatePicker.Separator,
  Trigger: BaseDatePicker.Trigger,
  TriggerIcon: BaseDatePicker.TriggerIcon,
  Content: BaseDatePicker.Content,
  Calendar: BaseDatePicker.Calendar,
};

/** The cocokits Date range picker as a namespace: the same parts as the {@link DatePicker}, with its own root. */
export const DateRangePicker: DateRangePickerNamespace = {
  Root: DateRangePickerRoot,
  Field: BaseDateRangePicker.Field,
  Segment: BaseDateRangePicker.Segment,
  Separator: BaseDateRangePicker.Separator,
  Trigger: BaseDateRangePicker.Trigger,
  TriggerIcon: BaseDateRangePicker.TriggerIcon,
  Content: BaseDateRangePicker.Content,
  Calendar: BaseDateRangePicker.Calendar,
};
