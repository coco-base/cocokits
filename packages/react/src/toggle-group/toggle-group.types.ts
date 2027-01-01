import type { ComponentPropsWithRef, FocusEvent, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { ToggleGroupChangeReason, ToggleGroupOrientation } from '@cocokits/machines/toggle-group';
import type { ChangeDetails } from '@cocokits/shared';

export type { ToggleGroupChangeReason, ToggleGroupOrientation };

/** What `onValueChange` receives besides the value: the `reason` and the `event` behind the change. */
export type ToggleGroupChangeDetails = ChangeDetails<ToggleGroupChangeReason>;

/**
 * The value of a ToggleGroup: the `value` of the pressed Toggle, or `null` while none is pressed. With `multiple`,
 * it is the list of pressed values in the order they were pressed.
 */
export type ToggleGroupValueOf<T extends string, M extends boolean | undefined> = M extends true
  ? readonly T[]
  : T | null;

/** The state of the ToggleGroup that the function form of `render` receives. */
export interface ToggleGroupState {
  /** The value of the pressed Toggle, `null` while none is pressed, or the list of values with `multiple`. */
  readonly value: string | readonly string[] | null;
  /** Whether several Toggles can be pressed. */
  readonly multiple: boolean;
  /** Whether the group is disabled, by its own prop or by its FormField. */
  readonly disabled: boolean;
  /** Whether the group is required. */
  readonly required: boolean;
  /** The axis of the arrow keys. */
  readonly orientation: ToggleGroupOrientation;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the group. Pass
 * all of them, `children` and `ref` included, to one element.
 */
export interface ToggleGroupRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-disabled` and `data-orientation`. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the group, the `ref` of the rendered element and the `ref` of the group itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/**
 * Props of the {@link ToggleGroup}. Native `div` props pass through to the root, and `ref` reaches it. Name the
 * group with a `Label` inside a `FormField`, or with `aria-label` or `aria-labelledby`.
 *
 * @typeParam T - The type of a Toggle `value`, a string type. @defaultValue string
 * @typeParam M - `true` when `multiple` is set, so the value is a list. @defaultValue false
 */
export interface ToggleGroupProps<T extends string = string, M extends boolean = false> extends Omit<
  ComponentPropsWithRef<'div'>,
  'color' | 'defaultValue'
> {
  /**
   * The Toggles of the group: any markup that holds `Toggle` elements, each with a `value`. When not set, the group
   * is empty.
   *
   * @example
   * <ToggleGroup aria-label="Alignment" defaultValue="left">
   *   <Toggle value="left" aria-label="Left">L</Toggle>
   *   <Toggle value="right" aria-label="Right">R</Toggle>
   * </ToggleGroup>
   */
  readonly children?: ReactNode | undefined;
  /**
   * The value of the pressed Toggle, or `null` while none is pressed. With `multiple`, the list of pressed values
   * in the order they were pressed. When not set, the group keeps its own value, which starts as `defaultValue`.
   *
   * @remarks
   * Setting it makes the group controlled.
   * If you do not update it after `onValueChange`, the old value stays. A value that matches no Toggle stays and
   * presses nothing. A value of the wrong shape (a list without `multiple`, a text with it) presses nothing, and
   * development logs an error. The group never rewrites it. The text `''` reads as none without `multiple`.
   *
   * @cckSemantic toggle-group.value
   */
  readonly value?: ToggleGroupValueOf<T, M> | undefined;
  /**
   * The start value of a group that you do not control with `value`. A form reset restores it. When not set, or
   * with `null`, no Toggle is pressed at the start.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: ToggleGroupValueOf<T, M> | undefined;
  /**
   * Called after the user presses or releases a Toggle, and after a form reset that changes the value. It receives
   * the new value and a details object with the `reason` and the `event`.
   *
   * It is never called when you change `value` yourself, or for a press that changes nothing (the last pressed
   * Toggle under `disallowEmpty`). The Toggles inside call no change of their own.
   *
   * @example
   * const [align, setAlign] = useState<string | null>('left');
   * <ToggleGroup aria-label="Alignment" value={align} onValueChange={(value) => setAlign(value)}>
   *   ...
   * </ToggleGroup>
   *
   * @cckSemantic toggle-group.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: ToggleGroupValueOf<T, M>, details: ToggleGroupChangeDetails) => void) | undefined;
  /**
   * Whether several Toggles can be pressed. The value is then a list, and the root is a `group` instead of a
   * `radiogroup`.
   *
   * @cckSemantic toggle-group.multiple
   * @defaultValue false
   */
  readonly multiple?: M | undefined;
  /**
   * Whether a press by the user may not leave the group with nothing pressed. A press on the last pressed Toggle
   * then changes nothing. When not set, the `toggleGroup` config applies, then `false`.
   *
   * @remarks
   * It does not press anything by itself.
   *
   * @cckSemantic toggle-group.disallowEmpty
   * @defaultValue false
   */
  readonly disallowEmpty?: boolean | undefined;
  /**
   * The axis of the arrow keys that move between the Toggles: Left and Right while `horizontal`, Up and Down while
   * `vertical`.
   *
   * @cckSemantic toggle-group.orientation
   * @defaultValue 'horizontal'
   */
  readonly orientation?: ToggleGroupOrientation | undefined;
  /**
   * Whether the arrow keys move from the last Toggle to the first, and from the first to the last. It is not a
   * config key.
   *
   * @cckSemantic toggle-group.loop
   * @defaultValue true
   */
  readonly loop?: boolean | undefined;
  /**
   * Whether every Toggle is disabled. The group then has no tab stop. A Toggle can also be disabled by its own
   * `disabled`.
   *
   * @cckSemantic toggle-group.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * The `name` of the hidden inputs, one for each pressed value. It is not written on the root. When not set and the
   * group is not required, the group makes no input.
   *
   * @cckSemantic toggle-group.name
   * @cckDefaultDiffers The prop is unset when not given.
   */
  readonly name?: string | undefined;
  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the group is outside its form. When not set,
   * the form around the group owns them.
   *
   * @remarks
   * It is not written on the root.
   *
   * @cckSemantic toggle-group.form
   */
  readonly form?: string | undefined;
  /**
   * Whether a Toggle must be pressed before the form can submit. While required and empty, one empty hidden input
   * blocks the submit and the focus moves to the tab stop. A single group also gets `aria-required`.
   *
   * @cckSemantic toggle-group.required
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the user has left the group. A value you pass wins. When not set, the group sets it after the focus
   * first leaves it.
   *
   * @remarks
   * The invalid state (`data-invalid`, and `aria-invalid` on a single group) shows while the group is `required`,
   * has no value and is touched or submitted. Pass `true` to start with it showing.
   *
   * @cckSemantic toggle-group.touched
   * @defaultValue false
   */
  readonly touched?: boolean | undefined;
  /**
   * Called when the focus leaves the group. It is not called when the focus moves between its toggles.
   *
   * @example
   * <ToggleGroup aria-label="Format" onBlur={() => setTouched(true)}>
   *   <Toggle value="bold">Bold</Toggle>
   * </ToggleGroup>
   *
   * @cckSemantic none
   * @cckParity A native event of the element, called only when the focus leaves the whole group.
   */
  readonly onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins: bind a form library state, and set it back
   * to `false` in your Reset button. When not set, a `submit` event of the form sets it, also a canceled one, and a
   * form reset clears it.
   *
   * @cckSemantic toggle-group.submitted
   * @defaultValue false
   */
  readonly submitted?: boolean | undefined;
  /**
   * Replaces the `<div>` of the group. Pass an element, or a function of the merged props and the
   * {@link ToggleGroupState}. When not set, the group renders a `<div>`.
   *
   * @remarks
   * The function must pass all props on, `ref` and `children` included, to one element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?:
    ReactElement | ((props: ToggleGroupRenderProps, state: ToggleGroupState) => ReactElement) | undefined;
}
