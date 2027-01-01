'use client';

import { useContext, type ReactElement } from 'react';
import {
  TimePicker as BaseTimePicker,
  type TimePickerRootProps as BaseTimePickerRootProps,
} from '@cocokits/react/time-picker';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { FormFieldThemeContext } from './theme-contexts';

type TimePickerOptions = CocokitsThemeConfig['components']['time-picker'];

/** The `size` values of the cocokits theme. */
export type TimePickerSize = TimePickerOptions['size']['values'][number];
/** The `indicator` values of the cocokits theme. */
export type TimePickerIndicator = TimePickerOptions['indicator']['values'][number];

/** Props of the themed {@link TimePicker.Root}: the base props plus the two cocokits options. */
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

function ThemedTimePickerRoot({ size, indicator, ...props }: TimePickerRootProps): ReactElement {
  const field = useContext(FormFieldThemeContext);
  return (
    <ThemeOptionsProvider
      componentName="time-picker"
      options={{ size: resolveInheritedValue(size, field.size), indicator }}
    >
      <BaseTimePicker.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link TimePicker.Root} component and its `displayName`. */
export interface TimePickerRootComponent {
  (props: TimePickerRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Time picker root. It renders the base Time picker root and supplies `size` and `indicator` to it, which
 * render `data-size` on the root and `data-indicator` on the list. Each option resolves in order: the prop, then (for
 * `size`) the size of the `FormField` around it, then the `ThemeProvider` override, then the config default; `null`
 * removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <TimePicker.Root size="lg" aria-label="Start" defaultValue="2026-12-05T09:30" />
 * @cckPart root
 */
export const TimePickerRoot: TimePickerRootComponent = Object.assign(ThemedTimePickerRoot, {
  displayName: 'TimePicker.Root',
});

/** The cocokits {@link TimePicker} parts: the themed `Root` and the base parts. */
interface TimePickerNamespace {
  readonly Root: TimePickerRootComponent;
  readonly Field: typeof BaseTimePicker.Field;
  readonly Trigger: typeof BaseTimePicker.Trigger;
  readonly TriggerIcon: typeof BaseTimePicker.TriggerIcon;
  readonly Content: typeof BaseTimePicker.Content;
}

/**
 * The cocokits Time picker as a namespace: the themed `TimePicker.Root` and the base `TimePicker.Field`,
 * `TimePicker.Trigger`, `TimePicker.TriggerIcon` and `TimePicker.Content`, which the theme styles through the options
 * of the root.
 */
export const TimePicker: TimePickerNamespace = {
  Root: TimePickerRoot,
  Field: BaseTimePicker.Field,
  Trigger: BaseTimePicker.Trigger,
  TriggerIcon: BaseTimePicker.TriggerIcon,
  Content: BaseTimePicker.Content,
};
