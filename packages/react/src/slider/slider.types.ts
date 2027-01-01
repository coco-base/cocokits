import type { ComponentPropsWithRef, ReactElement, ReactNode, Ref, RefCallback } from 'react';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type {
  SliderChangeReason,
  SliderLabels,
  SliderOrientation,
  SliderThumbIndex,
  SliderValue,
} from '@cocokits/machines/slider';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type { RenderProp } from '../internal/render-element';

export type { NumberFormatOptions, SliderChangeReason, SliderLabels, SliderOrientation, SliderThumbIndex, SliderValue };

/** The value of a Slider: a number for one thumb, or a pair `[start, end]` for a range. */
export type SliderValueType = SliderValue;

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type SliderChangeDetails = ReasonChangeEvent<SliderChangeReason>;

/** The state of the Root, the Track, the Range and the Value that the function form of `render` receives. */
export interface SliderState {
  /** The direction of the track. */
  readonly orientation: SliderOrientation;
  /** Whether the Slider is disabled. */
  readonly disabled: boolean;
  /** Whether a pointer is dragging a thumb. */
  readonly dragging: boolean;
  /** The value as it is shown: a number for one thumb, a pair for a range. */
  readonly value: SliderValueType;
}

/** The state of one Thumb that the function form of `render` receives. */
export interface SliderThumbState extends SliderState {
  /** The place of the thumb: `0` for the single thumb or the start of a range, `1` for the end. */
  readonly index: SliderThumbIndex;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface SliderRenderProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'ref'> {
  /** Any `data-*` attribute, such as `data-orientation` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/**
 * The element of a Slider Root, with the two methods of its handle. `focus()` focuses the first thumb. `reset()`
 * clears the touched, dirty and submitted facts.
 */
export interface SliderElement extends HTMLDivElement {
  /**
   * Clears the touched, dirty and submitted facts that the Slider tracks. The value stays, and nobody is told about
   * a change.
   *
   * @example
   * rootRef.current?.reset();
   */
  reset(): void;
}

/** Props of the {@link SliderRoot}. Native `div` props pass through, and `ref` reaches the element. */
export interface SliderRootProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'color' | 'defaultValue' | 'ref' | 'role' | 'onChange'
> {
  /**
   * The track, with its range and thumbs, and the value text. When not set, the Slider is empty.
   *
   * @example
   * <Slider.Root defaultValue={40} aria-label="Volume">
   *   <Slider.Track>
   *     <Slider.Range />
   *     <Slider.Thumb />
   *   </Slider.Track>
   *   <Slider.Value />
   * </Slider.Root>
   * @cckSemantic slider.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * The value: a number for one thumb, or a pair `[start, end]` for a range. Setting it makes the Slider controlled.
   * If you do not update it after `onValueChange`, the change still shows.
   *
   * When not set, the Slider keeps its own value, which starts as `defaultValue`. A value off the grid or outside the
   * scale is shown snapped and clamped, and nothing is reported for it.
   *
   * @cckSemantic slider.value
   */
  readonly value?: SliderValueType | undefined;
  /**
   * The start value of a Slider that you do not control with `value`. A form reset restores it. When not set, the
   * Slider starts with one thumb at `min`; a range needs its pair.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: SliderValueType | undefined;
  /**
   * Called after the user moves a thumb, and after a reset of the form that changes the value. It receives the new
   * value and a details object with the `reason` and the `event`.
   *
   * It is never called when you change `value` yourself.
   *
   * @example
   * const [volume, setVolume] = useState(40);
   * <Slider.Root value={volume} onValueChange={(value) => setVolume(value as number)} aria-label="Volume">
   *   ...
   * </Slider.Root>
   * @cckSemantic slider.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: SliderValueType, details: SliderChangeDetails) => void) | undefined;
  /**
   * Called once when the user ends a change, with the whole value. That happens when the pointer is released, after
   * each key that changed the value, and on the native `change` event of the input.
   *
   * It is not called when the value ended up as it began.
   *
   * @example
   * <Slider.Root defaultValue={40} aria-label="Volume" onValueCommit={(value) => save(value)}>
   *   ...
   * </Slider.Root>
   * @cckSemantic slider.valueCommit
   * @cckParity The end-of-change callback of this component.
   */
  readonly onValueCommit?: ((value: SliderValueType) => void) | undefined;
  /**
   * The lowest value. It must be below `max`; if not, `max` becomes `min` + 1.
   *
   * @defaultValue 0
   */
  readonly min?: number | undefined;
  /**
   * The highest value. A value above the last step is not reachable.
   *
   * @defaultValue 100
   */
  readonly max?: number | undefined;
  /**
   * The distance between two allowed values.
   *
   * @defaultValue 1
   */
  readonly step?: number | undefined;
  /**
   * The step of the Page Up and Page Down keys, and of Shift with an arrow key. It must be above 0; if not, the default
   * is used.
   *
   * @defaultValue 10 times the step
   */
  readonly largeStep?: number | undefined;
  /**
   * How many steps two thumbs of a range keep between them. A thumb stops at its neighbor. It has no effect with one
   * thumb.
   *
   * @defaultValue 0
   */
  readonly minStepsBetweenThumbs?: number | undefined;
  /**
   * The direction of the track. A vertical Slider has its lowest value at the bottom.
   *
   * @defaultValue 'horizontal'
   */
  readonly orientation?: SliderOrientation | undefined;
  /**
   * Whether the Slider is disabled. The inputs are disabled, so they take no focus and no change. A disabled
   * `fieldset` around it also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the Slider is read-only. A thumb can take the focus, but no key, press or native input changes the
   * value, and the form still sends it.
   *
   * @defaultValue false
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the field needs a value. It marks the Slider only: a Slider always has a value.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The inputs get `aria-invalid` only after the user has left the Slider or has
   * tried to submit the form.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the Slider is hidden. It sets the native `hidden` on the root. When not set, the Slider shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * Whether the user has left the Slider. A value you pass wins. When not set, the Slider sets it after the focus
   * leaves it.
   *
   * Moving between the two thumbs of a range does not count.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has changed the value. A value you pass wins. When not set, the Slider sets it after the first
   * change.
   */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins, so you can bind the submit state of a
   * form library.
   *
   * When not set, a `submit` event of the form sets it, also a canceled one, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * The name that `FormData` sends. A range sends two entries under it, unless a thumb has its own `name`. When not
   * set, the form does not send the Slider.
   *
   * @defaultValue ''
   * @cckSemantic slider.name
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that owns the inputs, for a Slider outside its form. When not set, the nearest form owns
   * them.
   *
   * @cckSemantic slider.form
   */
  readonly form?: string | undefined;
  /**
   * The `id` of the first input. The Label of a form field follows it. When not set, the Slider makes a unique id,
   * or inside a `FormField` uses the id of the field control.
   *
   * @cckSemantic slider.id
   */
  readonly id?: string | undefined;
  /**
   * The ids of the elements that describe the Slider. Inside a `FormField`, the ids of its hints and errors follow
   * them. When not set, only the field describes it.
   *
   * With a range, they describe the group.
   *
   * @cckSemantic *.ariaDescribedBy
   * @cckParity Spelled as the native `aria-describedby` attribute.
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * The accessible name of the Slider: of the thumb with one thumb, of the group with a range. When not set, a
   * `FormField` Label, or `aria-labelledby`, names it.
   *
   * @cckSemantic slider.aria-label
   * @cckParity A native attribute of the element.
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the Slider: the thumb with one thumb, the group with a range. When not set,
   * a `FormField` Label, or `aria-label`, names it.
   *
   * @cckSemantic slider.aria-labelledby
   * @cckParity A native attribute of the element.
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * How every shown number is formatted, as `Intl.NumberFormat` options: currency, percent and units. It sets the
   * text of the Value part and the `aria-valuetext` of the inputs. When not set, the plain number is shown, and the
   * inputs have no `aria-valuetext`.
   *
   * @example
   * <Slider.Root defaultValue={20} format={{ style: 'currency', currency: 'EUR' }} aria-label="Price">
   *   ...
   * </Slider.Root>
   * @cckSemantic slider.format
   */
  readonly format?: NumberFormatOptions | undefined;
  /**
   * The locale of the shown numbers, such as `'de-DE'`. When not set, the locale of the app-wide `ConfigProvider`
   * applies, then `'en-US'`.
   *
   * @cckSemantic slider.locale
   */
  readonly locale?: string | undefined;
  /**
   * The built-in texts. `minimum` and `maximum` name the two thumbs of a range. `range` is the function that makes the
   * Value text of a range from its two numbers.
   *
   * When not set, each text comes from the nearest `SliderConfigProvider`, then the app-wide `slider` config, then the
   * default.
   *
   * @example
   * <Slider.Root defaultValue={[20, 80]} labels={{ minimum: 'From', maximum: 'To' }} aria-label="Price">
   *   ...
   * </Slider.Root>
   * @cckSemantic slider.labels
   */
  readonly labels?: Partial<SliderLabels> | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element. The `ref` of the Root is the root element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<SliderRenderProps, SliderState> | undefined;
  /**
   * The ref of the root element. The element also has `focus()`, which focuses the first thumb, and `reset()`, which
   * clears the touched, dirty and submitted facts.
   *
   * @cckSemantic none
   * @cckParity The handle of the root element.
   */
  readonly ref?: Ref<SliderElement> | undefined;
}

/** Props of the {@link SliderTrack}. Native `span` props pass through. */
export interface SliderTrackProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The range and the thumbs. When not set, the track is empty.
   *
   * @example
   * <Slider.Track>
   *   <Slider.Range />
   *   <Slider.Thumb />
   * </Slider.Track>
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
 * Props of the {@link SliderRange}. Native `span` props pass through. The range writes the CSS variables
 * `--slider-range-start` and `--slider-range-end`, in percent of the track.
 */
export interface SliderRangeProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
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
 * Props of the {@link SliderThumb}. `className`, `style` and `render` go to the thumb element. Every other native
 * `input` prop passes through to the native range input, and `ref` reaches the input. The thumb writes the CSS
 * variable `--slider-thumb-position`, in percent of the track.
 */
export interface SliderThumbProps extends Omit<
  ComponentPropsWithRef<'input'>,
  | 'color'
  | 'size'
  | 'type'
  | 'role'
  | 'children'
  | 'value'
  | 'defaultValue'
  | 'checked'
  | 'defaultChecked'
  | 'min'
  | 'max'
  | 'step'
  | 'disabled'
  | 'readOnly'
  | 'required'
  | 'hidden'
  | 'form'
> {
  /**
   * The place of the thumb: `0` for the single thumb or the start of a range, `1` for the end of a range. Write it
   * so that the server render puts each thumb in place.
   *
   * @defaultValue 0
   * @cckSemantic slider.thumb.index
   * @cckParity The selectors of the thumb inputs name the place.
   */
  readonly index?: SliderThumbIndex | undefined;
  /**
   * The `id` of the input. When not set, the first input takes the `id` of the Root or of its form field, and the
   * other gets a generated id.
   *
   * @remarks
   * After the first client render, the `for` of the Value names the `id` you set. With one thumb, the `for` of the
   * field's Label names it too.
   *
   * @cckSemantic slider.thumb.id
   */
  readonly id?: string | undefined;
  /**
   * The name that `FormData` sends for this thumb. It wins over the `name` of the Root. When not set, the thumb takes
   * the `name` of the Root.
   *
   * @cckSemantic slider.thumb.name
   */
  readonly name?: string | undefined;
  /**
   * The accessible name of the thumb. When not set, a range names its thumbs with the `minimum` and `maximum` labels.
   *
   * @cckSemantic slider.thumb.aria-label
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the thumb. When not set, `aria-label` or the labels of the range name it.
   *
   * @cckSemantic slider.thumb.aria-labelledby
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The text a screen reader speaks for the value, such as `'20 euros'`. When not set, the formatted number is spoken
   * while the Root has `format`, else the number.
   *
   * @cckSemantic slider.thumb.aria-valuetext
   */
  readonly 'aria-valuetext'?: string | undefined;
  /**
   * Replaces the thumb element. Pass an element, or a function of the merged props and the state of the thumb. The
   * function must pass all props on, `ref` included, to one element that holds the input as its `children`.
   *
   * When not set, the thumb is a `<span>`. The `ref` reaches the input, not the thumb.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<SliderThumbRenderProps, SliderThumbState> | undefined;
}

/** The props that the function form of `render` of a Thumb receives. The `children` is the input. */
export interface SliderThumbRenderProps extends Omit<SliderRenderProps, 'children'> {
  /** The native input. Pass it on as the child of the thumb element. */
  readonly children: ReactNode;
}

/** Props of the {@link SliderValue}. Native `output` props pass through. */
export interface SliderValueProps extends Omit<ComponentPropsWithRef<'output'>, 'color' | 'children'> {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own `<output>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<SliderRenderProps, SliderState> | undefined;
}

/** A Slider part: a function component with its `displayName`. */
export interface SliderPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
