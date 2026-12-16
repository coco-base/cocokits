import type { ComponentPropsWithRef, ReactNode } from 'react';
import type { RenderProp } from '../internal/render-element';
import type { SliderRenderProps, SliderState } from './slider.types';

/**
 * Props of the {@link SliderMarks}. Native `span` props pass through. Write it inside the track. With no children,
 * it draws one mark at every step; write `Slider.Mark` parts in it to mark chosen values instead.
 */
export interface SliderMarksProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The `Slider.Mark` parts to draw. When not set, the part draws one mark at every step.
   *
   * @example
   * <Slider.Marks>
   *   <Slider.Mark value={0}>Low</Slider.Mark>
   *   <Slider.Mark value={100}>High</Slider.Mark>
   * </Slider.Marks>
   * @cckSemantic slider.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<SliderRenderProps, SliderState> | undefined;
}

/**
 * Props of the {@link SliderMark}. Native `span` props pass through; the children are the label of the mark.
 */
export interface SliderMarkProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The value the mark stands at. It need not be a step of the slider. A value outside `min` to `max` hides the
   * mark and logs a warning in development.
   *
   * @cckSemantic slider.mark.value
   * @example
   * <Slider.Mark value={50}>50</Slider.Mark>
   */
  readonly value: number;
  /**
   * The label of the mark. When not set, the mark is a dot.
   *
   * @example
   * <Slider.Mark value={50}>Half</Slider.Mark>
   * @cckSemantic slider.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<SliderRenderProps, SliderState> | undefined;
}
