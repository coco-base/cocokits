import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';

/**
 * A button that stays pressed: bold, favorite, mute. It renders a native `<button type="button">` with
 * `aria-pressed`. Bind the state with `v-model`; the content you write is the label or the icon.
 *
 * @remarks A click, Enter or Space flips the state. A `@click` that calls `preventDefault()` keeps it.
 *
 * The label must not change with the state: change the icon, or the pressed look, not the name. An icon-only Toggle
 * needs `aria-label`. In development a Toggle with no name logs a `CocoKits:` error.
 *
 * Inside a `ToggleGroup` the group owns the state. The Toggle is pressed when the group value holds its `value`.
 * Its own `v-model` and `defaultPressed` are ignored, and it emits nothing.
 *
 * A Toggle alone is not a form value. For a setting use the Switch, and for a form value the Checkbox.
 *
 * @example
 * <Toggle v-model="bold" aria-label="Bold"><SvgIcon icon-name="bold" /></Toggle>
 *
 * @cckPart root
 */
export interface ToggleProps {
  /**
   * Whether the Toggle is pressed, bound with `v-model`. When not set, the Toggle keeps its own state, which starts
   * as `defaultPressed`. Ignored inside a ToggleGroup.
   *
   * If you listen for changes and do not accept one, the change still shows.
   *
   * @cckSemantic toggle.pressed
   * @cckParity Bound with `v-model`.
   * @defaultValue false
   */
  readonly modelValue?: boolean | undefined;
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
   * The start state of a Toggle whose `v-model` is not bound. It is read once, when the Toggle is created.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue false
   */
  readonly defaultPressed?: boolean | undefined;
  /**
   * Whether the Toggle is disabled. A disabled Toggle changes nothing. Its group and a disabled `fieldset` disable it
   * too.
   *
   * @remarks The root gets `data-disabled`.
   *
   * @cckSemantic toggle.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * The value that identifies the Toggle in a ToggleGroup. Unused outside a group. When not set, a Toggle in a group
   * can never be pressed, and in development that logs a `CocoKits:` error.
   *
   * @remarks `''` counts as no value.
   *
   * @cckSemantic toggle.value
   */
  readonly value?: string | undefined;
  /**
   * The tag or component to render, in place of the `<button>`. The part keeps its state markers. It is ignored with
   * `asChild`.
   *
   * @remarks A tag other than `button` is not a native button. It gets `role="button"`, a tab stop, and Enter and
   * Space press it. While disabled it gets `aria-disabled`, is no tab stop, and no click reaches your listeners.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'button'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the root merges onto its first element or component child, instead of rendering a `<button>`.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/** The events of the Toggle. */
export interface ToggleEmits {
  /**
   * Emits the new state for `v-model` when the user presses the Toggle. It never emits when the parent sets the
   * state, nor inside a ToggleGroup.
   *
   * It is the only change event, and it carries the state only.
   *
   * @cckSemantic toggle.pressedChange
   * @cckParity The `update:modelValue` event is the Toggle's only change event; it carries the state only.
   */
  'update:modelValue': [pressed: boolean];
}
