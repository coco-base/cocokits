import type { Component } from 'vue';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type { NumberFieldLabels } from '@cocokits/machines/number-field';
import type { AsTag } from '@cocokits/vue-core';

export type { NumberFieldLabels, NumberFormatOptions };

/** The `as` and `asChild` props every part has; the TSDoc is repeated on each part. */
interface NumberFieldElementOptions {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class and its state. It
   * is ignored with `asChild`.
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
 * The group that holds the input and the buttons of a Number field. It renders a `<div role="group">`, the box when
 * the field stands alone, and the hidden input for forms. It holds the number, the limits and the format.
 *
 * The number is `number | null` and changes when the user commits (the input loses focus, Enter, a step), never at
 * each key. Bind it with `v-model`, or set `defaultValue` and let the field keep it. A change shows at once, also
 * when you do not take it. The input shows the number in the format of the `locale`, with `formatOptions` for a
 * currency, a percent or a unit.
 *
 * @remarks The field takes part in native forms. With `name`, `FormData` has the raw number (`1234.5`). With
 * `required`, the form does not submit while the field is empty. A form reset restores the start number. Enter
 * commits, and submits a form that has a submit button. Inside a FormField, the input is the control of the field: the
 * Label names it, and the hints and errors of the field describe it. The facts of the field are `data-*` attributes on
 * the root.
 *
 * @example
 * <NumberFieldRoot v-model="quantity" :min="1" :max="10">
 *   <NumberFieldDecrement />
 *   <NumberFieldInput aria-label="Quantity" />
 *   <NumberFieldIncrement />
 * </NumberFieldRoot>
 *
 * @cckPart root
 */
export interface NumberFieldRootProps extends NumberFieldElementOptions {
  /**
   * The number, or `null` for an empty input, bound with `v-model`. When not set, the field keeps its own number,
   * which starts as `defaultValue`.
   *
   * @remarks If you listen for changes and do not accept one, the change still shows. A number you write is shown as it
   * is, is not clamped, and makes the field invalid when it is outside `min` and `max`.
   *
   * @cckSemantic number-field.value
   * @cckParity Bound with `v-model`.
   * @defaultValue null
   */
  readonly modelValue?: number | null | undefined;
  /**
   * The modifiers of `v-model`. The framework fills it. The component declares it so the modifiers do not reach the
   * native element.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * The start number of a field whose `v-model` is not bound. It is read once, when the field is created, and a form
   * reset restores it. `null` starts with an empty input.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue null
   */
  readonly defaultValue?: number | null | undefined;
  /**
   * The smallest number. A commit and a step never go below it. When not set, there is no lower limit.
   *
   * @remarks Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is
   * stored as given and shown rounded.
   *
   * @example
   * <NumberFieldRoot :min="0">...</NumberFieldRoot>
   * @cckSemantic number-field.min
   */
  readonly min?: number | undefined;
  /**
   * The largest number. A commit and a step never go above it. When not set, there is no upper limit.
   *
   * @remarks Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is
   * stored as given and shown rounded.
   *
   * @example
   * <NumberFieldRoot :max="10">...</NumberFieldRoot>
   * @cckSemantic number-field.max
   */
  readonly max?: number | undefined;
  /**
   * How much an Arrow key or a button press adds or subtracts. With a percent format the value is a fraction, so use
   * `0.01`.
   *
   * @cckSemantic number-field.step
   * @defaultValue 1
   */
  readonly step?: number | undefined;
  /**
   * How much Shift with an Arrow key, Page Up and Page Down add or subtract. When not set, it is ten times `step`.
   *
   * @cckSemantic number-field.largeStep
   * @defaultValue `step` times ten
   */
  readonly largeStep?: number | undefined;
  /**
   * The `Intl.NumberFormat` options that decide how the number is shown and read: `style` (`'currency'`,
   * `'percent'`, `'unit'`), `currency`, `unit`, the digits. When not set, the number shows in the plain format of the
   * locale.
   *
   * @remarks The Playground has no control for this object. See the currency, percent and unit stories.
   *
   * @example
   * <NumberFieldRoot :format-options="{ style: 'currency', currency: 'EUR' }">...</NumberFieldRoot>
   * @cckSemantic number-field.formatOptions
   */
  readonly formatOptions?: NumberFormatOptions | undefined;
  /**
   * The BCP 47 language tag the number is shown and read with, such as `de-DE`. When not set, the app-wide locale is
   * used, then `en-US`.
   *
   * @cckSemantic number-field.locale
   */
  readonly locale?: string | undefined;
  /**
   * The accessible names of the two buttons. A key you leave out takes the value of the config, then the English
   * default.
   *
   * @remarks The Playground has no control for this object. See the labels story.
   *
   * @example
   * <NumberFieldRoot :labels="{ increment: 'Mehr', decrement: 'Weniger' }">...</NumberFieldRoot>
   * @cckSemantic number-field.labels
   * @defaultValue the config, then 'Increase' and 'Decrease'
   */
  readonly labels?: Partial<NumberFieldLabels> | undefined;
  /**
   * The `name` that `FormData` sends, with the number as `1234.5`. When not set, the form does not send the field.
   *
   * @remarks The field adds one hidden input under this name. The input never has a `name`.
   *
   * @cckSemantic number-field.name
   * @cckParity A native attribute of the hidden input that carries the number.
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that the field belongs to. Use it when the field is outside its form. When not set, the form
   * around the field owns it.
   *
   * @cckSemantic number-field.form
   * @cckParity A native attribute of the input and the hidden input.
   */
  readonly form?: string | undefined;
  /**
   * The `id` of the input. Inside a FormField, an `id` you write wins, and the Label follows it. When not set, the
   * input inside a FormField gets `<fieldId>-control`.
   *
   * @cckSemantic number-field.id
   */
  readonly id?: string | undefined;
  /**
   * Whether the field is disabled. The input, the buttons and the hidden input are natively disabled. A disabled
   * `fieldset` around it, or a disabled FormField, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the field is read-only. The user can focus the input and select its text, but the number does not
   * change, and the buttons are disabled.
   *
   * @cckSemantic number-field.readOnly
   * @cckParity Spelled as the native `readonly` attribute.
   * @defaultValue false
   */
  readonly readonly?: boolean | undefined;
  /**
   * Whether the field must have a number before the form can submit. The hidden input gets the native `required`,
   * and the input gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The input gets `aria-invalid` only after the user has left the field or has
   * tried to submit the form. A number outside `min` and `max` also counts as invalid.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an asynchronous check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the field is hidden. It sets the native `hidden` attribute on the root.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   * @defaultValue false
   */
  readonly hidden?: boolean | undefined;
  /**
   * The ids of the elements that describe the input. They come after the ids of `NumberFieldInput`. When not set, only
   * the field describes the input.
   *
   * @remarks Inside a FormField, the ids of its hints and then of its errors follow. Write it as `aria-describedby` in a
   * template. The prop is its camel-case form.
   * @cckSemantic number-field.ariaDescribedBy
   */
  readonly ariaDescribedby?: string | undefined;
  /** Whether the user left the input. When not set, the field sets it after the first blur. */
  readonly touched?: boolean | undefined;
  /** Whether the user changed the number. When not set, the field sets it after the first change. */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user tried to submit the form. Bind it to the submit state of your forms library. When not set, a
   * `submit` event of the form sets it, a canceled one too, and a reset clears it.
   */
  readonly submitted?: boolean | undefined;
}

/** The events of the NumberFieldRoot. */
export interface NumberFieldRootEmits {
  /**
   * Emits the new number for `v-model` after a commit (the input loses focus, Enter), after a step, and after a form
   * reset that changes it. A held button emits for every step. It never fires while the user types, and never when
   * your code sets the number.
   *
   * @remarks
   * A field that you disable while the user types commits the text, and this fires right after the disable.
   *
   * @example
   * <NumberFieldRoot :model-value="quantity" @update:model-value="(next) => (quantity = next)">...</NumberFieldRoot>
   *
   * @cckSemantic number-field.valueChange
   * @cckParity The `update:modelValue` event is the only change event; it carries the value only.
   */
  'update:modelValue': [value: number | null];
  /**
   * Emits once when the focus leaves the input, after the typed number is committed. It carries the `blur` event of
   * the input.
   *
   * @remarks Vue's own `blur` does not bubble, so `@blur` on this component would otherwise never fire. A mouse press
   * on an increase or decrease button keeps the focus in the input, so it emits nothing.
   *
   * @example
   * <NumberFieldRoot v-model="quantity" @blur="touched = true">...</NumberFieldRoot>
   *
   * @cckSemantic none
   * @cckParity The native `blur` does not bubble; this event reports it once, when the focus leaves the input.
   */
  blur: [event: FocusEvent];
}

/**
 * The text input of a Number field. It renders a native `<input type="text" role="spinbutton">` that shows the
 * number in the format of the locale. It is the only tab stop of the field and the control of a FormField.
 *
 * @remarks While the user types, the input shows the typed text, and a key that can not become a number is refused.
 * The text is committed when the input loses focus and on Enter. Arrow keys add or subtract `step`. Shift with an
 * arrow, Page Up and Page Down add or subtract `largeStep`. Home and End jump to `min` and `max` when they are set.
 * Inside a FormField, the Label names the input. Outside it, add `aria-label` or `aria-labelledby`.
 *
 * @example
 * <NumberFieldInput aria-label="Quantity" placeholder="0" />
 *
 * @cckPart input
 */
export interface NumberFieldInputProps extends NumberFieldElementOptions {
  /**
   * The `inputmode` of the input, which picks the on-screen keyboard. It wins over the rule of the field.
   *
   * When not set, it is `numeric` with `min` of 0 or more and no fraction digits. With fraction digits it is
   * `decimal`. In every other case it is `text`, because a phone keypad may have no minus key.
   *
   * @cckSemantic number-field.input.inputMode
   */
  readonly inputmode?: string | undefined;
  /**
   * The ids of the elements that describe the input. They come first in `aria-describedby`; the ids of a FormField's
   * hints and errors follow. When not set, only the hints and errors of the FormField describe the input.
   *
   * @cckSemantic number-field.input.ariaDescribedBy
   * @remarks Write it as `aria-describedby` in a template. The prop is its camel-case form.
   */
  readonly ariaDescribedby?: string | undefined;
}

/**
 * The button that adds `step`. It renders a `<button type="button">` that is not in the tab order, and it repeats
 * while it is held. Content you give replaces the default icon.
 *
 * @example
 * <NumberFieldIncrement />
 *
 * @cckPart increment
 */
export interface NumberFieldIncrementProps extends NumberFieldElementOptions {
  /**
   * Whether the button is disabled. It also is, whatever you set, while the field is disabled or read-only or the
   * number is at its limit.
   *
   * @cckSemantic number-field.increment.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
}

/**
 * The button that subtracts `step`. It renders a `<button type="button">` that is not in the tab order, and it
 * repeats while it is held. Content you give replaces the default icon.
 *
 * @example
 * <NumberFieldDecrement />
 *
 * @cckPart decrement
 */
export interface NumberFieldDecrementProps extends NumberFieldElementOptions {
  /**
   * Whether the button is disabled. It also is, whatever you set, while the field is disabled or read-only or the
   * number is at its limit.
   *
   * @cckSemantic number-field.decrement.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
}
