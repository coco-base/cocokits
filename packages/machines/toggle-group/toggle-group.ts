import { resolveNextIndex, resolveTabStop } from '@cocokits/cdk/roving-focus';
import { dataAttr } from '@cocokits/utils';
import { toggleCheckboxGroupValue } from '../checkbox-group';
import { getFormFieldControlProps, groupLabelledBy, type FormFieldControlContext } from '../form-field';
import { toggleGroupAnatomy } from './toggle-group.anatomy';
import type {
  ToggleGroupEvent,
  ToggleGroupItem,
  ToggleGroupKeyBinding,
  ToggleGroupParts,
  ToggleGroupRootProps,
  ToggleGroupState,
  ToggleGroupToggleFacts,
  ToggleGroupTransition,
} from './toggle-group.types';

/** The development warning for a group that nothing names. */
export const TOGGLE_GROUP_NAME_WARNING =
  'CocoKits: a toggle group has no name. Put it in a FormField with a Label, or give it aria-label or aria-labelledby.';

/**
 * The handled keys, as data. The meta keyboard table has one row per `row`. Space and Enter are native: they
 * press the focused Toggle. The arrows of the other axis are not handled.
 */
export const toggleGroupKeymap: readonly ToggleGroupKeyBinding[] = [
  { keys: ['ArrowRight', 'ArrowLeft'], row: 'ArrowRight / ArrowLeft' },
  { keys: ['ArrowDown', 'ArrowUp'], row: 'ArrowDown / ArrowUp' },
  { keys: ['Home', 'End'], row: 'Home / End' },
];

/** The value of an item; `''` counts as no value, as in the Radio group. */
const valueOf = (item: ToggleGroupItem): string | undefined => (item.value === '' ? undefined : item.value);

/** A Toggle without a value can never be pressed, so it is not a target of the keys or the tab stop. */
function isUnavailable(item: ToggleGroupItem, state: ToggleGroupState): boolean {
  return state.disabled === true || item.disabled === true || valueOf(item) === undefined;
}

/**
 * Whether the value has the shape of the mode: a text (or none) while single, a list (or none) while
 * `multiple`. An adapter logs one development error for a `false` and never rewrites the value.
 *
 * @param state - The group state; only `value` and `multiple` are read.
 * @returns `true` for none, a text while single and a list while `multiple`.
 */
export function isToggleGroupValueShapeValid(state: Pick<ToggleGroupState, 'value' | 'multiple'>): boolean {
  if (state.value === null || state.value === undefined) return true;
  return state.multiple === true ? Array.isArray(state.value) : typeof state.value === 'string';
}

/**
 * Compares two group values, so an adapter can tell whether a new value changes anything (a form reset).
 *
 * @param a - A group value.
 * @param b - Another group value.
 * @returns `true` for two lists with the same texts in the same order, or for the same text; `undefined` and `null`
 * are the same none.
 */
export function isSameToggleGroupValue(a: ToggleGroupState['value'], b: ToggleGroupState['value']): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((text, i) => text === b[i]);
  return (a ?? null) === (b ?? null);
}

/**
 * Compares two lists of registered Toggles, so an adapter keeps its list while nothing differs.
 *
 * @param a - The registered Toggles in document order.
 * @param b - Another such list.
 * @returns `true` for the same length and, at each place, the same `value` and `disabled`.
 */
export function isSameToggleGroupItems(a: readonly ToggleGroupItem[], b: readonly ToggleGroupItem[]): boolean {
  return a.length === b.length && a.every((item, i) => item.value === b[i]?.value && item.disabled === b[i]?.disabled);
}

/** The pressed values in press order; a value of the wrong shape and, while single, `''` are none. */
function pressedValues(state: ToggleGroupState): readonly string[] {
  if (!isToggleGroupValueShapeValid(state)) return [];
  const { value } = state;
  if (state.multiple === true) return (value ?? []) as readonly string[];
  return typeof value === 'string' && value !== '' ? [value] : [];
}

/** Whether the item's value is among the pressed values. */
function isPressedItem(pressed: readonly string[], item: ToggleGroupItem): boolean {
  const value = valueOf(item);
  return value !== undefined && pressed.includes(value);
}

/** The value of the Toggle that holds the single tab stop, or `undefined` when there is none. */
function tabStop(state: ToggleGroupState): string | undefined {
  if (state.disabled === true) return undefined;
  const pressed = pressedValues(state);
  const index = resolveTabStop(
    state.items.map((item) => ({ disabled: isUnavailable(item, state) })),
    state.items.findIndex((item) => !isUnavailable(item, state) && isPressedItem(pressed, item)),
  );
  return state.items[index] ? valueOf(state.items[index]) : undefined;
}

/**
 * Computes what the adapter does after an event. Pure.
 *
 * A press returns the new group value, or nothing when it changes nothing: a Toggle that is not available, or the
 * last pressed Toggle under `disallowEmpty`. A key move only focuses; it never returns a value.
 *
 * @param state - The group state.
 * @param event - The press or the key move the adapter got.
 * @returns The new `value` or the `focus` target; empty when nothing changes.
 */
export function transitionToggleGroup(state: ToggleGroupState, event: ToggleGroupEvent): ToggleGroupTransition {
  const target = state.items.find((item) => valueOf(item) === event.value);
  if (!target || event.value === undefined || isUnavailable(target, state)) return {};
  if (event.type === 'TOGGLE.NAVIGATE') return { focus: event.value };
  const pressed = pressedValues(state);
  const isPressed = pressed.includes(event.value);
  if (isPressed && pressed.length === 1 && state.disallowEmpty === true) return {};
  if (state.multiple === true) return { value: toggleCheckboxGroupValue(pressed, event.value, !isPressed) };
  return { value: isPressed ? null : event.value };
}

function isHandledKey(event: KeyboardEvent): boolean {
  return (
    !event.defaultPrevented &&
    !event.isComposing &&
    !(event.altKey || event.ctrlKey || event.metaKey) &&
    toggleGroupKeymap.some((binding) => binding.keys.includes(event.key))
  );
}

function onKeyDown(
  state: ToggleGroupState,
  send: (event: ToggleGroupEvent) => void,
): (event: KeyboardEvent, current: string | undefined) => void {
  return (event, current) => {
    if (state.disabled === true || current === undefined || !isHandledKey(event)) return;
    const from = state.items.findIndex((item) => valueOf(item) === current);
    if (from < 0) return;
    const next = resolveNextIndex({
      key: event.key,
      count: state.items.length,
      current: from,
      isDisabled: (index) => {
        const item = state.items[index];
        return item === undefined || isUnavailable(item, state);
      },
      orientation: state.orientation ?? 'horizontal',
      loop: state.loop !== false,
    });
    // An arrow of the other axis gives `null`: the key is not ours and the page may scroll.
    if (next === null) return;
    event.preventDefault();
    const target = next === from ? undefined : state.items[next];
    const value = target && valueOf(target);
    if (value !== undefined) send({ type: 'TOGGLE.NAVIGATE', value, event });
  };
}

/** The group is invalid: the `invalid` fact, or required with nothing pressed. */
const isInvalid = (state: ToggleGroupState): boolean =>
  state.invalid === true || (state.required === true && pressedValues(state).length === 0);

/** Whether the invalid state shows: invalid, and the user left the group or tried to submit. */
const isInvalidShown = (state: ToggleGroupState): boolean =>
  isInvalid(state) && (state.touched === true || state.submitted === true);

function rootProps(
  state: ToggleGroupState,
  send: (event: ToggleGroupEvent) => void,
  field: FormFieldControlContext | undefined,
  control: { readonly id?: string | undefined; readonly 'aria-describedby'?: string | undefined },
): ToggleGroupRootProps {
  const single = state.multiple !== true;
  const orientation = state.orientation ?? 'horizontal';
  return {
    class: toggleGroupAnatomy.classes.root,
    role: single ? 'radiogroup' : 'group',
    id: control.id,
    'aria-label': state.ariaLabel === '' ? undefined : state.ariaLabel,
    'aria-labelledby': groupLabelledBy(state, field),
    'aria-describedby': control['aria-describedby'],
    'aria-orientation': single ? orientation : undefined,
    'aria-required': single && state.required === true ? 'true' : undefined,
    'aria-disabled': state.disabled === true ? 'true' : undefined,
    'aria-invalid': single && isInvalidShown(state) ? 'true' : undefined,
    'data-orientation': orientation,
    'data-multiple': dataAttr(state.multiple),
    'data-disabled': dataAttr(state.disabled),
    'data-required': dataAttr(state.required),
    'data-invalid': dataAttr(isInvalidShown(state)),
    onKeyDown: onKeyDown(state, send),
  };
}

/**
 * Computes the props of the root, the facts of each Toggle, the hidden inputs and the state the group reports
 * to its field. Pure: no DOM, same result on the server and the client. The key handler sends events; it
 * computes nothing while the props are computed.
 *
 * Inside a FormField the group is the labelled element of the field: the Label names it through
 * `aria-labelledby` unless the author named it, the hints and errors describe it, and the disabled, required and
 * invalid facts of the field reach it by OR. It reports `group`, so the Label renders no `for`.
 *
 * @param state - The author's props and the tracked facts.
 * @param send - Receives the event of the key handler; pass it to {@link transitionToggleGroup}.
 * @param field - What the enclosing FormField gives the group; leave it out outside a field.
 * @returns The root props, a function per Toggle for its facts, the hidden inputs and the control state.
 */
export function getToggleGroupProps(
  state: ToggleGroupState,
  send: (event: ToggleGroupEvent) => void,
  field?: FormFieldControlContext,
): ToggleGroupParts {
  const pressed = pressedValues(state);
  const { root, control } = getFormFieldControlProps(
    {
      id: state.id,
      ariaDescribedBy: state.ariaDescribedBy,
      name: state.name,
      controlPath: state.controlPath,
      disabled: state.disabled,
      required: state.required,
      invalid: state.invalid,
      touched: state.touched,
      submitted: state.submitted,
      filled: pressed.length > 0,
    },
    field,
  );
  // The facts of the field join the group's own, so the Toggles, the tab stop and the keys follow them.
  const resolved: ToggleGroupState = {
    ...state,
    disabled: control.disabled,
    required: control.required,
    invalid: control.invalid,
  };
  const stop = tabStop(resolved);
  const ariaLabelledBy = groupLabelledBy(state, field);
  return {
    root: rootProps(resolved, send, field, root),
    toggle(item): ToggleGroupToggleFacts {
      const value = valueOf(item);
      let tabIndex: 0 | -1 | undefined;
      if (resolved.mounted === true) tabIndex = value !== undefined && value === stop ? 0 : -1;
      return {
        pressed: isPressedItem(pressed, item),
        disabled: resolved.disabled === true || item.disabled === true ? true : undefined,
        role: resolved.multiple === true ? undefined : 'radio',
        tabIndex,
      };
    },
    formInput: {
      name: root.name,
      disabled: root.disabled,
      required: root.required,
      values: pressed.length === 0 && root.required === true ? [''] : pressed,
    },
    named: (state.ariaLabel !== undefined && state.ariaLabel !== '') || ariaLabelledBy !== undefined,
    control: { ...control, invalid: isInvalid(resolved), group: true },
  };
}
