import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { ReasonChangeEvent } from '@cocokits/shared';
import type { ButtonRenderProps } from '../internal/button-element.types';

/** What `onPressedChange` receives besides the new state: the `reason` (always `user`) and the `event` behind it. */
export type ToggleChangeDetails = ReasonChangeEvent<'user'>;

/** The state of the Toggle that the function form of `render` receives. */
export interface ToggleState {
  /** Whether the Toggle is pressed. */
  readonly pressed: boolean;
  /** Whether the Toggle is disabled. */
  readonly disabled: boolean;
}

/**
 * The props that the function form of `render` receives: the native button props merged with the props of the
 * Toggle. Pass all of them, `ref` included, to one element.
 */
export type ToggleRenderProps = ButtonRenderProps;

/**
 * Props of the {@link Toggle}. Native button props pass through. Name an icon-only Toggle with `aria-label`; the
 * name must not change with the state.
 */
export interface ToggleProps extends Omit<
  ComponentPropsWithRef<'button'>,
  'color' | 'disabled' | 'value' | 'defaultValue'
> {
  /**
   * The label or the icon of the Toggle. When not set, the Toggle is empty, so you must give it an `aria-label`.
   *
   * @example
   * <Toggle aria-label="Bold">B</Toggle>
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the Toggle is pressed. Setting it makes the Toggle controlled. When not set, the Toggle keeps its own
   * state, which starts as `defaultPressed`.
   *
   * @remarks
   * If you do not update it after `onPressedChange`, the old state stays. Inside a `ToggleGroup` it does nothing:
   * the group holds the state.
   *
   * @cckSemantic toggle.pressed
   * @defaultValue false
   */
  readonly pressed?: boolean | undefined;
  /**
   * The start state of a Toggle that you do not control with `pressed`.
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   * @defaultValue false
   */
  readonly defaultPressed?: boolean | undefined;
  /**
   * Called after the user presses or releases the Toggle, with the new state and a details object with the `reason`
   * and the `event`. It is never called when you change `pressed` yourself. To refuse a change, call
   * `preventDefault()` in your `onClick`, or do not update a controlled `pressed`.
   *
   * @example
   * const [bold, setBold] = useState(false);
   * <Toggle aria-label="Bold" pressed={bold} onPressedChange={setBold}>B</Toggle>
   *
   * @cckSemantic toggle.pressedChange
   * @cckParity The change callback of this component.
   */
  readonly onPressedChange?: ((pressed: boolean, details: ToggleChangeDetails) => void) | undefined;
  /**
   * Whether the user cannot use the Toggle. A native button gets `disabled`. A disabled `ToggleGroup` or `fieldset`
   * also disables it.
   *
   * @cckSemantic toggle.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * The value that identifies the Toggle in a `ToggleGroup`. The Toggle is pressed while the value of the group
   * holds it. When not set, the Toggle has no value.
   *
   * @remarks
   * It is not written on the element.
   * Outside a group it does nothing. In a group, a Toggle without a value can never be pressed, and `''` counts as
   * no value; development logs an error.
   *
   * @cckSemantic toggle.value
   */
  readonly value?: string | undefined;
  /**
   * Replaces the `<button>` of the Toggle. Pass an element, or a function of the merged props and the
   * {@link ToggleState}. When not set, the Toggle renders a `<button>`.
   *
   * @remarks
   * The function must pass all props on, `ref` included, to one element.
   *
   * An element that is not a `<button>` also needs `nativeButton={false}`.
   *
   * @example
   * <Tooltip.Trigger render={<Toggle aria-label="Bold" />}>B</Tooltip.Trigger>
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: ReactElement | ((props: ToggleRenderProps, state: ToggleState) => ReactElement) | undefined;
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element:
   * the Toggle then adds `role="button"`, a tab stop and the Enter and Space keys.
   *
   * @cckSemantic none
   * @cckParity A flag for an element that is not a native button.
   * @defaultValue true
   */
  readonly nativeButton?: boolean | undefined;
}
