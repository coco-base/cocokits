import { dataAttr } from '@cocokits/utils';
import { toggleAnatomy } from './toggle.anatomy';
import type { ToggleProps, ToggleRootProps } from './toggle.types';

const asText = (value: boolean): 'true' | 'false' => (value ? 'true' : 'false');

/** The disabled markers of the element kind, and the tab stop. */
function disabledProps(
  props: Pick<ToggleProps, 'element'>,
  disabled: boolean,
  stop: ToggleRootProps['tabIndex'],
): Pick<ToggleRootProps, 'disabled' | 'aria-disabled' | 'tabIndex'> {
  const other = props.element === 'other';
  return {
    disabled: disabled && !other ? true : undefined,
    'aria-disabled': disabled && other ? 'true' : undefined,
    tabIndex: stop ?? (disabled && other ? -1 : undefined),
  };
}

/**
 * Computes the root props of a Toggle. Pure: no DOM, same result on server and client.
 *
 * Alone, the Toggle is a button with `aria-pressed`. Inside a Toggle group the group owns the state: the Toggle
 * takes `pressed`, `disabled`, the role and the tab stop from the facts the group gives and ignores its own
 * `pressed`. Inside a single group the role is `radio` and the state is `aria-checked`.
 *
 * @param props - The element kind, the Toggle's own state and the facts of its group.
 * @returns The class, the ARIA state, the disabled markers for the element kind and the `data-*`.
 */
export function getToggleProps({ element, pressed = false, disabled = false, group }: ToggleProps): ToggleRootProps {
  const isPressed = group ? group.pressed : pressed;
  const isDisabled = disabled || group?.disabled === true;
  const radio = group?.role === 'radio';
  return {
    class: toggleAnatomy.classes.root,
    role: radio ? 'radio' : undefined,
    'aria-pressed': radio ? undefined : asText(isPressed),
    'aria-checked': radio ? asText(isPressed) : undefined,
    ...disabledProps({ element }, isDisabled, group?.tabIndex),
    'data-pressed': dataAttr(isPressed),
    'data-disabled': dataAttr(isDisabled),
  };
}
