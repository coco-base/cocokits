'use client';

import type { ReactElement } from 'react';
import { Slider as BaseSlider, type SliderRootProps as BaseSliderRootProps } from '@cocokits/react/slider';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type SliderOptions = CocokitsThemeConfig['components']['slider'];

/** The `size` values of the cocokits theme. */
export type SliderSize = SliderOptions['size']['values'][number];
/** The `color` values of the cocokits theme. */
export type SliderColor = SliderOptions['color']['values'][number];

/** Props of the themed {@link Slider.Root}: the base props plus the two cocokits options. */
export interface SliderRootProps extends BaseSliderRootProps {
  /**
   * Size of the track and the thumb.
   */
  readonly size?: SliderSize | null | undefined;
  /**
   * Color family of the filled range, rendered as `data-cck-color`.
   */
  readonly color?: SliderColor | null | undefined;
}

function ThemedSliderRoot({ size, color, ...props }: SliderRootProps): ReactElement {
  return (
    <ThemeOptionsProvider componentName="slider" options={{ size, color }}>
      <BaseSlider.Root {...props} />
    </ThemeOptionsProvider>
  );
}

/** The themed {@link Slider.Root} component and its `displayName`. */
export interface SliderRootComponent {
  (props: SliderRootProps): ReactElement;
  displayName: string;
}

/**
 * The cocokits Slider root. It renders the base Slider root and supplies `size` and `color` to it, which renders
 * the `data-*` attributes on the root. Each option resolves in order: the prop, then the `ThemeProvider`
 * override, then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <Slider.Root defaultValue={40} size="lg" color="success" aria-label="Volume">
 *   <Slider.Track>
 *     <Slider.Range />
 *     <Slider.Thumb />
 *   </Slider.Track>
 * </Slider.Root>
 * @cckPart root
 */
export const SliderRoot: SliderRootComponent = Object.assign(ThemedSliderRoot, { displayName: 'Slider.Root' });

/** The cocokits {@link Slider} parts: the themed `Root` and the base `Track`, `Range`, `Marks`, `Mark`, `Thumb` and `Value`. */
interface SliderNamespace {
  readonly Root: SliderRootComponent;
  readonly Track: typeof BaseSlider.Track;
  readonly Range: typeof BaseSlider.Range;
  readonly Marks: typeof BaseSlider.Marks;
  readonly Mark: typeof BaseSlider.Mark;
  readonly Thumb: typeof BaseSlider.Thumb;
  readonly Value: typeof BaseSlider.Value;
}

/**
 * The cocokits Slider as a namespace: the themed `Slider.Root` and the base `Slider.Track`, `Slider.Range`,
 * `Slider.Marks`, `Slider.Mark`, `Slider.Thumb` and `Slider.Value`, which the theme styles through the options of the root.
 */
export const Slider: SliderNamespace = {
  Root: SliderRoot,
  Track: BaseSlider.Track,
  Range: BaseSlider.Range,
  Marks: BaseSlider.Marks,
  Mark: BaseSlider.Mark,
  Thumb: BaseSlider.Thumb,
  Value: BaseSlider.Value,
};
