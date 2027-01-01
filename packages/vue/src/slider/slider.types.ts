import type { Component } from 'vue';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type {
  SliderChangeReason,
  SliderLabels,
  SliderOrientation,
  SliderThumbIndex,
  SliderValue,
} from '@cocokits/machines/slider';
import type { AsTag } from '@cocokits/vue-core';

export type { NumberFormatOptions, SliderChangeReason, SliderLabels, SliderOrientation, SliderThumbIndex, SliderValue };

/** The value of a Slider: a number for one thumb, or a pair `[start, end]` for a range. */
export type SliderValueType = number | readonly [number, number];

/** The `as` and `asChild` props every Slider part has. */
export interface SliderPartProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. When
   * not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * A control that picks a number on a track with one thumb, or a range with two. It renders a `<div>` around the
 * track, the range, the thumbs and the optional value text. Each thumb holds a native `<input type="range">`, so
 * keys, screen readers, touch and forms work as the platform does.
 *
 * The value is a number for one thumb and a pair `[start, end]` for a range. The shape picks the mode, and the
 * thumbs you write must match it. Bind it with `v-model`, or set `defaultValue` and let the Slider keep it. A press
 * on the track moves the nearest thumb.
 *
 * Name it. With one thumb, use `aria-label`, `aria-labelledby` or the Label of a `FormField`. A range is a group
 * named the same way. Its thumbs are called "Minimum" and "Maximum" unless you set the `labels`.
 *
 * The root has the state as `data-*` attributes. Other native `div` attributes fall through to the root.
 *
 * @example
 * <SliderRoot v-model="volume" aria-label="Volume">
 *   <SliderTrack>
 *     <SliderRange />
 *     <SliderMarks>
 *       <SliderMark :value="0">0</SliderMark>
 *       <SliderMark :value="100">100</SliderMark>
 *     </SliderMarks>
 *     <SliderThumb />
 *   </SliderTrack>
 *   <SliderValue />
 * </SliderRoot>
 *
 * @cckPart root
 */
export interface SliderRootProps extends SliderPartProps {
  /**
   * The value, bound with `v-model`: a number for one thumb, or a pair `[start, end]` for a range. When not set, the
   * Slider keeps its own value, which starts as `defaultValue`.
   *
   * If you listen for changes and do not accept one, the change still shows. A value off the grid or outside the scale
   * is shown snapped and clamped, and nothing is emitted for it.
   *
   * @cckSemantic slider.value
   * @cckParity Bound with `v-model`.
   */
  readonly modelValue?: SliderValueType | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. The framework fills it. The component declares it so the
   * modifiers do not reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start value of a Slider whose `v-model` is not bound. It is read once, when the Slider is created. A form
   * reset restores it.
   *
   * A bound `modelValue` ignores it. When not set, the Slider starts with one thumb at `min`; a range needs its pair.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   */
  readonly defaultValue?: SliderValueType | undefined;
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
   * @cckSemantic slider.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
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
   * Whether the user has left the Slider. A value you pass wins.
   *
   * When not set, the Slider sets it after the focus leaves it. Moving between the two thumbs of a range does not
   * count.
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
   * The ids of the elements that describe the Slider. Inside a FormField, the ids of its hints and then of its
   * errors come after them.
   *
   * With a range, they describe the group. When not set, only the field describes it.
   *
   * @cckSemantic *.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
  /**
   * The accessible name of the Slider: of the thumb with one thumb, of the group with a range. When not set, a
   * FormField Label, or `ariaLabelledby`, names it.
   *
   * @cckSemantic slider.aria-label
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The id of the element that names the Slider: the thumb with one thumb, the group with a range. When not set, a
   * FormField Label, or `ariaLabel`, names it.
   *
   * @cckSemantic slider.aria-labelledby
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * How every shown number is formatted, as `Intl.NumberFormat` options: currency, percent and units. It sets the
   * text of the Value part and the `aria-valuetext` of the inputs. When not set, the plain number is shown, and the
   * inputs have no `aria-valuetext`.
   *
   * @example
   * <SliderRoot :default-value="20" :format="{ style: 'currency', currency: 'EUR' }" aria-label="Price">...</SliderRoot>
   * @cckSemantic slider.format
   */
  readonly format?: NumberFormatOptions | undefined;
  /**
   * The locale of the shown numbers, such as `'de-DE'`. When not set, the locale of `provideConfig` applies, then
   * `'en-US'`.
   *
   * @cckSemantic slider.locale
   */
  readonly locale?: string | undefined;
  /**
   * The built-in texts. `minimum` and `maximum` name the two thumbs of a range. `range` is the function that makes the
   * Value text of a range from its two numbers.
   *
   * When not set, each text comes from the nearest `provideSliderConfig`, then the app-wide `slider` config, then the
   * default.
   *
   * @example
   * <SliderRoot :default-value="[20, 80]" :labels="{ minimum: 'From', maximum: 'To' }" aria-label="Price">...</SliderRoot>
   * @cckSemantic slider.labels
   */
  readonly labels?: Partial<SliderLabels> | undefined;
}

/** The events of the SliderRoot. */
export interface SliderRootEmits {
  /**
   * Emits the new value for `v-model` after the user moves a thumb, and after a reset of the form that changes
   * the value. It carries the value only, no reason. A write from outside emits nothing.
   *
   * @example
   * <SliderRoot :model-value="volume" @update:model-value="(value) => (volume = value)">...</SliderRoot>
   *
   * @cckSemantic slider.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries no reason.
   */
  'update:modelValue': [value: SliderValueType];
  /**
   * Emits once when the user ends a change, with the whole value. That happens when the pointer is released, after
   * each key that changed the value, and on the native `change` event of the input. It does not emit when the value
   * ended up as it began.
   *
   * @example
   * <SliderRoot :default-value="40" aria-label="Volume" @value-commit="save">...</SliderRoot>
   *
   * @cckSemantic slider.valueCommit
   * @cckParity The end-of-change event of this component.
   */
  valueCommit: [value: SliderValueType];
  /**
   * Emits when the focus leaves the slider, not while it moves between the thumbs. Vue's own `blur` does not bubble,
   * so `@blur` on this component would otherwise never fire for a thumb. It carries the `focusout` event.
   *
   * @example
   * <SliderRoot v-model="volume" aria-label="Volume" @blur="touched = true">...</SliderRoot>
   *
   * @cckSemantic none
   * @cckParity The native `focusout` bubbles; this event reports it once, when the focus leaves.
   */
  blur: [event: FocusEvent];
}

/**
 * The pointer target of the Slider. It renders a `<span>` that holds the range and the thumbs. A press on it moves
 * the nearest thumb to the pointer, and a drag follows the pointer until it is released.
 *
 * Native `span` attributes fall through to the element.
 *
 * @example
 * <SliderTrack>
 *   <SliderRange />
 *   <SliderThumb />
 * </SliderTrack>
 *
 * @cckPart track
 */
export type SliderTrackProps = SliderPartProps;

/**
 * The filled part of the track: from its start to the thumb, or between the two thumbs of a range. It renders a
 * decorative `<span>` and sets `--slider-range-start` and `--slider-range-end`, in percent of the track. The server
 * render has them already.
 *
 * @example
 * <SliderRange />
 *
 * @cckPart range
 */
export type SliderRangeProps = SliderPartProps;

/**
 * The box of the marks, written inside the track. It renders a decorative `<span>`, hidden from assistive
 * technology, that holds one mark at a place of the scale. With no content it draws a mark at every step; write
 * `SliderMark` parts in it to mark chosen values, with or without a label.
 *
 * A mark under the filled range has `data-in-range`. The places are percents of the track, so the server render
 * has them already.
 *
 * @example
 * <SliderTrack>
 *   <SliderRange />
 *   <SliderMarks />
 *   <SliderThumb />
 * </SliderTrack>
 *
 * @cckPart marks
 */
export type SliderMarksProps = SliderPartProps;

/**
 * One mark at a value of the scale, written inside `SliderMarks`. It renders a decorative `<span>` whose content is
 * its label; with no content it is a dot.
 *
 * It sets `--slider-mark-position` in percent of the track and has `data-in-range` while its value lies in the
 * filled range. A mark does not limit the value.
 *
 * @example
 * <SliderMarks>
 *   <SliderMark :value="0">Low</SliderMark>
 *   <SliderMark :value="100">High</SliderMark>
 * </SliderMarks>
 *
 * @cckPart mark
 */
export interface SliderMarkProps extends SliderPartProps {
  /**
   * The value the mark stands at. It need not be a step of the slider. A value outside `min` to `max` hides the
   * mark and logs a warning in development.
   *
   * @cckSemantic slider.mark.value
   * @example
   * <SliderMark :value="50">50</SliderMark>
   */
  readonly value: number;
}

/**
 * The text of the value. It renders an `<output>` that lists the ids of the inputs in `for` and does not announce
 * changes, because the slider already speaks its value. A range shows the text of the `range` label, such as
 * `20 – 80`.
 *
 * @example
 * <SliderValue />
 *
 * @cckPart value
 */
export type SliderValueProps = SliderPartProps;

/**
 * The handle of the Slider. It renders a `<span>` that holds the native `<input type="range">` of the thumb, and
 * sets `--slider-thumb-position`, in percent of the track.
 *
 * With one thumb, write one `SliderThumb`. A range needs two, with `index` `0` and `1`, so that the server render
 * puts each thumb in place. The thumb of a range stops at its neighbor.
 *
 * `class` and `style` go to the thumb element. Every other attribute and listener goes to the input, which has the
 * keys, the focus and the form value. The theme hides the input and shows the thumb in its place.
 *
 * @example
 * <SliderRoot :default-value="[20, 80]" aria-label="Price">
 *   <SliderTrack>
 *     <SliderRange />
 *     <SliderThumb :index="0" />
 *     <SliderThumb :index="1" />
 *   </SliderTrack>
 * </SliderRoot>
 *
 * @cckPart thumb
 */
export interface SliderThumbProps extends SliderPartProps {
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
   * The `id` of the input. When not set, the first input takes the `id` of the slider or of its form field, and the
   * other gets a generated id.
   *
   * @remarks
   * After mount, the `for` of the Value names the `id` you set. With one thumb, the `for` of the field's Label
   * names it too.
   *
   * @cckSemantic slider.thumb.id
   */
  readonly id?: string | undefined;
  /**
   * The name that `FormData` sends for this thumb. It wins over the `name` of the root. When not set, the thumb takes
   * the `name` of the root.
   *
   * @cckSemantic slider.thumb.name
   */
  readonly name?: string | undefined;
  /**
   * The accessible name of the thumb. When not set, a range names its thumbs with the `minimum` and `maximum` labels.
   *
   * @cckSemantic slider.thumb.aria-label
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The id of the element that names the thumb. When not set, `ariaLabel` or the labels of the range name it.
   *
   * @cckSemantic slider.thumb.aria-labelledby
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
  /**
   * The text a screen reader speaks for the value, such as `'20 euros'`. When not set, the formatted number is spoken
   * while the root has `format`, else the number.
   *
   * @cckSemantic slider.thumb.aria-valuetext
   * @remarks Write it as `aria-valuetext` in a template. The prop is its camel-case form.
   */
  readonly ariaValuetext?: string | undefined;
}
