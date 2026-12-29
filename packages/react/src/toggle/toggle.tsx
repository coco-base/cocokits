'use client';

import { isValidElement, useRef, type MouseEvent, type ReactElement, type Ref } from 'react';
import { getToggleProps, toggleAnatomy } from '@cocokits/machines/toggle';
import { toReactProps, useFormParticipation, useThemeAttrs } from '@cocokits/react-core';
import { nonNativeButtonProps, useElementKind } from '../internal/button-kind';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useToggleGroupContext } from '../internal/toggle-group-context';
import { useControllableState } from '../internal/use-controllable-state';
import { heardBlurProps, useMissedBlur } from '../internal/use-focused-fact';
import { useMergedRef } from '../internal/use-merged-ref';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useToggleGroupItem } from './use-toggle-group-item';
import type { ToggleChangeDetails, ToggleProps, ToggleRenderProps, ToggleState } from './toggle.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the pressed state; a consumer value can never replace them. */
const RESERVED = ['aria-pressed', 'aria-checked', 'data-pressed', 'data-disabled'];

const NAME_FIX =
  'Put text inside it, or add an aria-label or an aria-labelledby that points to an element with text. The label must not change with the state.';

const defined = (props: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(props).filter(([, value]) => value !== undefined));

function ToggleImpl({
  pressed: pressedProp,
  defaultPressed = false,
  onPressedChange,
  disabled = false,
  value,
  render,
  nativeButton = true,
  ref,
  children,
  ...rest
}: ToggleProps): ReactElement {
  const group = useToggleGroupContext();
  const themeAttrs = useThemeAttrs(toggleAnatomy).root;
  const elementRef = useRef<HTMLButtonElement | null>(null);
  const [own, setOwn] = useControllableState<boolean, ToggleChangeDetails>({
    value: pressedProp,
    defaultValue: defaultPressed,
    onChange: onPressedChange,
    name: '<Toggle pressed>',
  });
  // The cdk reports a reset, a submit attempt and a disabling fieldset of the owner form of the button.
  const participation = useFormParticipation({
    elementRef,
    getValue: () => elementRef.current?.value ?? '',
    onReset: (event) => {
      group?.reset(event);
    },
  });
  const isDisabled = disabled || participation.fieldsetDisabled;
  // `''` counts as no value, as in the Radio group.
  const itemValue = value === '' ? undefined : value;

  useToggleGroupItem({
    group,
    itemValue,
    disabled: isDisabled,
    fieldsetDisabled: participation.fieldsetDisabled,
    elementRef,
    submitted: participation.submitted,
  });
  useUnnamedWarning('Toggle', elementRef, {
    level: 'error',
    fix: NAME_FIX,
    key: [rest['aria-label'], rest['aria-labelledby']].join('|'),
  });

  useMissedBlur(elementRef);

  const facts = group?.facts({ value: itemValue, disabled: isDisabled });
  const parts = getToggleProps({
    element: nativeButton ? 'button' : 'other',
    pressed: own,
    disabled: isDisabled,
    group: facts,
  });
  const isPressed = parts['data-pressed'] !== undefined;
  const blocked = parts.disabled === true || parts['aria-disabled'] === 'true';

  const elementProp = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const kindRef = useElementKind('Toggle', nativeButton, useMergedRef<HTMLElement>(ref, elementProp, undefined));
  const mergedRef = useMergedRef<HTMLElement>(kindRef, elementRef, undefined);

  const ours = {
    ...themeAttrs,
    ...(nativeButton ? { type: 'button' } : nonNativeButtonProps()),
    ...defined(toReactProps(parts)),
    ...heardBlurProps,
    // A disabled element that is not a native button gets no click, whoever listens.
    ...(blocked && !nativeButton
      ? {
          onClickCapture: (event: MouseEvent<HTMLElement>) => {
            if (event.defaultPrevented) return;
            event.preventDefault();
            event.stopPropagation();
          },
        }
      : {}),
    // After the consumer's `onClick`: their `preventDefault()` keeps the state.
    onClick: (event: MouseEvent<HTMLElement>) => {
      if (event.defaultPrevented || blocked) return;
      if (group) {
        if (itemValue !== undefined) group.press(itemValue, event.nativeEvent);
        return;
      }
      setOwn(!own, { reason: 'user', event: event.nativeEvent });
    },
    ref: mergedRef,
    children,
  };
  const props = mergeProps(ours, withoutReserved(rest, RESERVED)) as unknown as ToggleRenderProps;
  return renderElement<ToggleRenderProps, ToggleState>(render, 'button', props, {
    pressed: isPressed,
    disabled: blocked,
  });
}

/** The {@link Toggle} component and its `displayName`. */
interface ToggleComponent {
  (props: ToggleProps): ReactElement;
  displayName: string;
}

/**
 * A button that stays pressed, such as bold, favourite or mute. A click, Enter or Space presses it or releases it.
 *
 * @remarks
 * It renders a `<button type="button">` with `aria-pressed`, always `"true"` or `"false"`. Native button props pass
 * through, and `ref` reaches the element.
 *
 * The label must not change with the state; change an icon instead. A Toggle with only an icon needs `aria-label`;
 * in development, a Toggle with no accessible name logs an error.
 *
 * Control the state with `pressed` and `onPressedChange`, or set `defaultPressed` and let the Toggle keep it.
 * `onPressedChange` runs only after the user pressed it, never when you change `pressed`. A click handler of yours
 * that calls `preventDefault()` keeps the state.
 *
 * Inside a `ToggleGroup`, the group owns the state: the Toggle is pressed while the value of the group holds its
 * `value`. Its own `pressed`, `defaultPressed` and `onPressedChange` do nothing there. In a single group the Toggle
 * gets `role="radio"` and `aria-checked` instead of `aria-pressed`.
 *
 * A Toggle is not a form value. For a form value use a Switch, a Checkbox or a `ToggleGroup`.
 *
 * @example
 * <Toggle aria-label="Bold" defaultPressed>B</Toggle>
 * @cckPart root
 * @param props - The Toggle props.
 * @returns The rendered element.
 */
export const Toggle: ToggleComponent = Object.assign(ToggleImpl, { displayName: 'Toggle' });
