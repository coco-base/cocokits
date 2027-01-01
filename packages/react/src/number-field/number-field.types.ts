import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, Ref, RefCallback } from 'react';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import type { NumberFieldChangeReason, NumberFieldLabels } from '@cocokits/machines/number-field';
import type { ReasonChangeEvent } from '@cocokits/shared';

export type { NumberFieldChangeReason, NumberFieldLabels, NumberFormatOptions };

/** What `onValueChange` receives besides the number: the `reason` and the `event` behind the change. */
export type NumberFieldChangeDetails = ReasonChangeEvent<NumberFieldChangeReason>;

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass all
 * of them, `ref` included, to one element.
 */
export interface NumberFieldRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute: the facts of the field and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/**
 * The `render` prop of a Number field part: an element, or a function of the merged props. The function form does not
 * work from a Server Component.
 */
export type NumberFieldRender = ReactElement | ((props: NumberFieldRenderProps) => ReactElement);

/** The element that `ref` reaches, with the two methods of the Number field: `focus()` and `reset()`. */
export interface NumberFieldElement extends HTMLElement {
  /**
   * Moves the focus to the input of the field.
   *
   * @example
   * ref.current?.focus();
   * @cckSemantic number-field.focus
   */
  focus(options?: FocusOptions): void;
  /**
   * Clears the touched, dirty and submitted facts of the field. The value and the text do not change, and
   * `onValueChange` is not called.
   *
   * @example
   * ref.current?.reset();
   * @cckSemantic number-field.reset
   */
  reset(): void;
}

/** The `render` prop every part has; its TSDoc is repeated on each part's props. */
interface NumberFieldRenderOption {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props that returns an element. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: NumberFieldRender | undefined;
}

/**
 * Props of the {@link NumberFieldRoot}. Native `div` props pass through to the root, and `ref` reaches it. The root
 * is the group, and the box when the field stands alone.
 */
export interface NumberFieldRootProps
  extends
    Omit<
      ComponentPropsWithRef<'div'>,
      'ref' | 'color' | 'defaultValue' | 'id' | 'hidden' | 'onChange' | 'aria-describedby'
    >,
    NumberFieldRenderOption {
  /**
   * The ref of the field. It reaches the root element, with the methods `focus()` and `reset()` added. When not
   * set, the field gives its element to nobody.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<NumberFieldElement> | Ref<HTMLDivElement> | undefined;
  /**
   * The number, or `null` for an empty input. Setting `value` makes the field controlled.
   *
   * When not set, the field keeps its own number, which starts as `defaultValue`.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the change still shows. A number you write is shown as it is, is not
   * clamped, and makes the field invalid when it is outside `min` and `max`.
   *
   * @cckSemantic number-field.value
   * @defaultValue null
   */
  readonly value?: number | null | undefined;
  /**
   * The start number of a field that you do not control with `value`. A form reset restores it. `null` starts with an
   * empty input.
   *
   * @defaultValue null
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: number | null | undefined;
  /**
   * Called after the user commits a number (the input loses focus, Enter), steps it, and after a form reset that changes the number. It
   * receives the new number and a details object with the `reason` (`'input-blur'`, `'keyboard'`,
   * `'increment-press'`, `'decrement-press'` or `'form-reset'`) and the `event`. A held button calls it for every
   * step.
   *
   * @remarks The number is `null` when the input is empty.
   * @remarks
   * It is never called when you change `value` yourself, and never while the user types. A field that you disable while
   * the user types commits the text, and this is called right after the disable.
   *
   * @example
   * const [quantity, setQuantity] = useState<number | null>(2);
   * <NumberField.Root value={quantity} onValueChange={(next) => setQuantity(next)}>...</NumberField.Root>
   *
   * @cckSemantic number-field.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: number | null, details: NumberFieldChangeDetails) => void) | undefined;
  /**
   * The smallest number. A commit and a step never go below it. When not set, there is no lower limit.
   *
   * @remarks
   * Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is stored as given and shown rounded.
   *
   * @example
   * <NumberField.Root min={0}>...</NumberField.Root>
   * @cckSemantic number-field.min
   */
  readonly min?: number | undefined;
  /**
   * The largest number. A commit and a step never go above it. When not set, there is no upper limit.
   *
   * @remarks
   * Give a limit the format can show, such as `1.5` with one fraction digit. A limit with more digits is stored as given and shown rounded.
   *
   * @example
   * <NumberField.Root max={10}>...</NumberField.Root>
   * @cckSemantic number-field.max
   */
  readonly max?: number | undefined;
  /**
   * How much an Arrow key or a button press adds or subtracts. With a percent format the value is a fraction, so use `0.01`.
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
   * The `Intl.NumberFormat` options that decide how the number is shown and read: `style` (`'currency'`, `'percent'`, `'unit'`), `currency`, `unit`, the digits. When not set, the number shows in the plain format of the locale.
   *
   * @remarks
   * The Playground has no control for this object. See the currency, percent and unit stories.
   *
   * @example
   * <NumberField.Root formatOptions={{ style: 'currency', currency: 'EUR' }}>...</NumberField.Root>
   * @cckSemantic number-field.formatOptions
   */
  readonly formatOptions?: NumberFormatOptions | undefined;
  /**
   * The BCP 47 language tag the number is shown and read with, such as `de-DE`. When not set, the app-wide locale is used, then `en-US`.
   *
   * @cckSemantic number-field.locale
   */
  readonly locale?: string | undefined;
  /**
   * The accessible names of the two buttons. A key you leave out takes the value of the config, then the English default.
   *
   * @remarks
   * The Playground has no control for this object. See the labels story.
   *
   * @example
   * <NumberField.Root labels={{ increment: 'Mehr', decrement: 'Weniger' }}>...</NumberField.Root>
   * @cckSemantic number-field.labels
   * @defaultValue the config, then 'Increase' and 'Decrease'
   */
  readonly labels?: Partial<NumberFieldLabels> | undefined;
  /**
   * The `name` that `FormData` sends, with the number as `1234.5`. When not set, the form does not send the field.
   *
   * @remarks
   * The field adds one hidden input under this name. The input never has a `name`.
   *
   * @example
   * <form>
   *   <NumberField.Root name="quantity" required>...</NumberField.Root>
   *   <button type="submit">Send</button>
   * </form>
   * @cckSemantic number-field.name
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that the field belongs to. Use it when the field is outside its form. When not set, the form around the field owns it.
   *
   * @cckSemantic number-field.form
   */
  readonly form?: string | undefined;
  /**
   * The `id` of the input. Inside a `FormField`, an `id` you write wins, and the `Label` follows it. When not set, the
   * input inside a `FormField` gets `<fieldId>-control`.
   *
   * @cckSemantic number-field.id
   */
  readonly id?: string | undefined;
  /**
   * Whether the field is disabled. The input, the buttons and the hidden input are natively disabled. A disabled
   * `fieldset` around it, or a disabled `FormField`, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the field is read-only. The user can focus the input and select its text, but the number does not
   * change, and the buttons are disabled.
   *
   * @defaultValue false
   */
  readonly readOnly?: boolean | undefined;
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
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the user has left the input. A value you pass wins. When not set, the field sets it after the first blur.
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user has changed the number. A value you pass wins. When not set, the field sets it after the first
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
   * Whether the field is hidden. It sets the native `hidden`. When not set, the field shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * The ids of the elements that describe the input. They come after the ids of `NumberField.Input`. When not set, only
   * the field describes the input.
   *
   * @remarks Inside a `FormField`, the ids of its hints and then of its errors follow.
   * @cckSemantic number-field.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * The parts: `NumberField.Input` and, optionally, `NumberField.Increment` and `NumberField.Decrement`, in the order
   * you want them on the screen. When not set, the field renders no input.
   *
   * @example
   * <NumberField.Root>
   *   <NumberField.Input aria-label="Quantity" />
   * </NumberField.Root>
   * @cckSemantic number-field.default
   */
  readonly children?: ReactNode | undefined;
}

/**
 * Props of the {@link NumberFieldInput}: native `input` props and `render`. `type`, `role`, `value` and `name` are the
 * field's.
 */
export interface NumberFieldInputProps
  extends
    Omit<
      ComponentPropsWithRef<'input'>,
      | 'color'
      | 'children'
      | 'value'
      | 'defaultValue'
      | 'type'
      | 'role'
      | 'id'
      | 'name'
      | 'form'
      | 'disabled'
      | 'readOnly'
      | 'required'
      | 'hidden'
      | 'inputMode'
      | 'aria-describedby'
    >,
    NumberFieldRenderOption {
  /**
   * The `inputmode` of the input, which picks the on-screen keyboard, and wins over the rule of the field.
   *
   * When not set, a `min` of 0 or more gives `numeric` without fraction digits and `decimal` with them. Else it is `text`: a phone keypad may have no minus key.
   *
   * @cckSemantic number-field.input.inputMode
   */
  readonly inputMode?: string | undefined;
  /**
   * The ids of the elements that describe the input. They come first in `aria-describedby`; the ids of a form field's hints and errors follow. When not set, only the form field describes the input.
   *
   * @cckSemantic number-field.input.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
}

/**
 * Props that {@link NumberFieldIncrement} and {@link NumberFieldDecrement} share: native `button` props and `render`.
 * Content you give replaces the default icon.
 */
export interface NumberFieldStepperProps
  extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'type' | 'tabIndex'>, NumberFieldRenderOption {
  /** The icon or text of the button. When not set, the default icon shows. */
  readonly children?: ReactNode | undefined;
  /** Whether the button is disabled. */
  readonly disabled?: boolean | undefined;
}

/**
 * Props of {@link NumberFieldIncrement}: native `button` props and `render`.
 *
 * @cckPart increment
 */
export interface NumberFieldIncrementProps extends NumberFieldStepperProps {
  /**
   * The icon or text of the button. When not set, the icon the theme names in `components.number-field.icons` shows,
   * else the default `plus`.
   *
   * @example
   * <NumberField.Increment>More</NumberField.Increment>
   * @cckSemantic number-field.default
   */
  readonly children?: ReactNode | undefined;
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
 * Props of {@link NumberFieldDecrement}: native `button` props and `render`.
 *
 * @cckPart decrement
 */
export interface NumberFieldDecrementProps extends NumberFieldStepperProps {
  /**
   * The icon or text of the button. When not set, the icon the theme names in `components.number-field.icons` shows,
   * else the default `minus`.
   *
   * @example
   * <NumberField.Decrement>Less</NumberField.Decrement>
   * @cckSemantic number-field.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the button is disabled. It also is, whatever you set, while the field is disabled or read-only or the
   * number is at its limit.
   *
   * @cckSemantic number-field.decrement.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
}

/** A Number field part: a function component with its `displayName`. */
export interface NumberFieldPart<P> {
  (props: P): ReactElement;
  displayName: string;
}
