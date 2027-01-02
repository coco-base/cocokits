import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { ToggleGroupChangeReason, ToggleGroupOrientation } from '@cocokits/machines/toggle-group';

export type { ToggleGroupChangeReason, ToggleGroupOrientation };

/**
 * The value of a ToggleGroup. A single group holds a `T`, or `null` for nothing pressed. A group with `multiple`
 * holds a list of `T`, in the order they were pressed.
 *
 * @typeParam T - The type of the value of one Toggle. When not set, it is `string`.
 * @typeParam M - Whether the group is `multiple`: `true` makes the value a list. When not set, it is `false`.
 */
export type ToggleGroupValueOf<T extends string = string, M extends boolean = false> = M extends true
  ? readonly T[]
  : T | null;

/**
 * A set of Toggles with one value: one pressed Toggle, or several with `multiple`. It renders a `<div>` with the
 * `radiogroup` role, or `group` with `multiple`. Bind the value with `v-model`.
 *
 * @remarks A single group with `disallowEmpty` is a segmented control.
 *
 * The items are `Toggle` components, each known by its `value`. The group is one Tab stop: the first pressed Toggle,
 * else the first enabled one. The arrow keys of the `orientation`, Home and End move the focus and never change the
 * value. Space and Enter press.
 *
 * With `name` or `required`, the group renders hidden native inputs, one per pressed value. So `FormData`, native
 * `required`, `form` and a form reset work. Inside a `FormField` the group is the control of the field.
 *
 * Name the group with `aria-label`, `aria-labelledby` or the Label of its FormField. Without a name, development logs
 * a `CocoKits:` warning.
 *
 * @example
 * <ToggleGroup v-model="align" aria-label="Alignment" disallow-empty>
 *   <Toggle value="left">Left</Toggle>
 *   <Toggle value="center">Center</Toggle>
 * </ToggleGroup>
 *
 * @typeParam T - The type of the value of one Toggle. The default is `string`.
 * @typeParam M - The type of `multiple`. `true` makes the value a list. The default is `false`.
 * @cckPart root
 */
export interface ToggleGroupProps<T extends string = string, M extends boolean = false> {
  /**
   * The pressed value, bound with `v-model`: a `T` or `null` for nothing, or a list of `T` with `multiple`. In single
   * mode `''` also means nothing. When not set, the group keeps its own value, which starts as `defaultValue`.
   *
   * @remarks A value that matches no Toggle is kept and presses nothing.
   *
   * A value of the wrong shape (a list while single, a text while `multiple`) presses nothing. It logs a `CocoKits:`
   * error in development, and the group never rewrites it.
   *
   * To change the list from outside, replace the array, do not change it in place.
   *
   * @cckSemantic toggle-group.value
   * @cckParity Bound with `v-model`.
   * @defaultValue null
   */
  readonly modelValue?: ToggleGroupValueOf<T, M> | undefined;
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
   * The start value of a group whose `v-model` is not bound. It is read once, when the group is created. When not set,
   * or with `null`, nothing starts pressed.
   *
   * @remarks A form reset returns to the value the group had when it was created.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   */
  readonly defaultValue?: ToggleGroupValueOf<T, M> | undefined;
  /**
   * Whether several Toggles can be pressed. The value is then a list, and the root has the role `group`.
   *
   * @remarks The root gets `data-multiple`. Changing it at run time does not convert the value.
   *
   * @cckSemantic toggle-group.multiple
   * @defaultValue false
   */
  readonly multiple?: (M & boolean) | undefined;
  /**
   * Whether a press cannot leave the group with nothing pressed. When not set, the `toggleGroup` config applies, then
   * `false`.
   *
   * @remarks The last pressed Toggle stays pressed and nothing is emitted. It guards user presses only.
   *
   * @cckSemantic toggle-group.disallowEmpty
   * @defaultValue false
   */
  readonly disallowEmpty?: boolean | undefined;
  /**
   * The axis of the arrow keys: `horizontal` uses ArrowLeft and ArrowRight, `vertical` uses ArrowUp and ArrowDown.
   * The keys of the other axis do nothing.
   *
   * @cckSemantic toggle-group.orientation
   * @defaultValue 'horizontal'
   */
  readonly orientation?: ToggleGroupOrientation | undefined;
  /**
   * Whether the arrow keys go from the last Toggle to the first and back. With `false`, they stop at the end.
   *
   * @cckSemantic toggle-group.loop
   * @defaultValue true
   */
  readonly loop?: boolean | undefined;
  /**
   * Whether every Toggle is disabled. It also removes the Tab stop. The `disabled` of a Toggle and a disabled
   * `fieldset` disable Toggles too.
   *
   * @cckSemantic toggle-group.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * The `name` of the hidden native inputs: `FormData` submits one entry per pressed value. When not set, the group
   * renders no input, unless it is `required`. It is not rendered on the root.
   *
   * @cckSemantic toggle-group.name
   * @cckDefaultDiffers The prop is unset when not given.
   */
  readonly name?: string | undefined;
  /**
   * The id of the form that the hidden inputs belong to. Use it when the group is outside its form. When not set,
   * the form around the group owns them.
   *
   * @remarks It is not rendered on the root.
   *
   * @cckSemantic toggle-group.form
   */
  readonly form?: string | undefined;
  /**
   * Whether a Toggle must be pressed. While nothing is pressed, one empty required input blocks the submit of the
   * form.
   *
   * @cckSemantic toggle-group.required
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the user has left the group. A required group with no value shows the invalid state once it is touched.
   * When not set, the group becomes touched after the focus left it once, and a form reset clears that.
   *
   * @example
   * <ToggleGroup v-model="size" :touched="form.touched" aria-label="Size" required />
   *
   * @cckSemantic toggle-group.touched
   * @defaultValue false
   */
  readonly touched?: boolean | undefined;
  /**
   * Whether the user tried to submit the form of the group. Bind it to the submit state of your forms library. When
   * not set, a `submit` event of the form sets it, and a reset clears it.
   *
   * @cckSemantic toggle-group.submitted
   * @defaultValue false
   */
  readonly submitted?: boolean | undefined;
  /**
   * The tag or component to render, in place of the `<div>`. The part keeps its role, state and handlers. It is
   * ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'div'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the root merges onto its first element or component child, instead of rendering a `<div>`.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The events of the ToggleGroup.
 *
 * @typeParam T - The type of the value of one Toggle. The default is `string`.
 * @typeParam M - The type of `multiple`. The default is `false`.
 */
export interface ToggleGroupEmits<T extends string = string, M extends boolean = false> {
  /**
   * Emits the new value for `v-model` when the user presses a Toggle that changes the value, and when a reset of the
   * form changes it. It never emits when the parent sets the value.
   *
   * It is the only change event, and it carries the value only.
   *
   * @example
   * <ToggleGroup :model-value="align" aria-label="Alignment" @update:model-value="(value) => save(value)" />
   *
   * @cckSemantic toggle-group.valueChange
   * @cckParity The `update:modelValue` event is the group's only change event; it carries the value only.
   */
  'update:modelValue': [value: ToggleGroupValueOf<T, M>];
  /**
   * Emits when the focus leaves the group, not while it moves between its Toggles. Vue's own `blur` does not bubble,
   * so `@blur` on this component would otherwise never fire for an inner control. It carries the `focusout` event.
   *
   * @example
   * <ToggleGroup v-model="value" aria-label="Size" @blur="touched = true" />
   *
   * @cckSemantic none
   * @cckParity The native `focusout` bubbles; this event reports it once, when the focus leaves.
   */
  blur: [event: FocusEvent];
}
