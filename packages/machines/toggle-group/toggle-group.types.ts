import type { FormFieldControlProps, FormFieldControlState, FormHiddenInputProps } from '../form-field';

/**
 * Which arrow keys move focus through the Toggles.
 *
 * @cckValue horizontal - ArrowLeft and ArrowRight move focus.
 * @cckValue vertical - ArrowUp and ArrowDown move focus.
 */
export type ToggleGroupOrientation = 'horizontal' | 'vertical';

/**
 * Why the group value changed.
 *
 * @cckValue user - The user pressed or released a Toggle.
 * @cckValue form-reset - The owner form was reset.
 */
export type ToggleGroupChangeReason = 'user' | 'form-reset';

/** One registered Toggle, read in document order by the adapter. */
export interface ToggleGroupItem {
  /**
   * The Toggle's value, which identifies it. A Toggle without one (or with `''`) can never be pressed, is never
   * the tab stop and is skipped by the keys.
   */
  readonly value?: string | undefined;
  /** The Toggle's own disabled state, including a disabling fieldset. @defaultValue false */
  readonly disabled?: boolean | undefined;
}

/**
 * Inputs of `getToggleGroupProps` and `transitionToggleGroup`: the shared control props (see
 * {@link FormFieldControlProps}) plus the value, the mode and the registered Toggles. A missing fact is `false`.
 */
export interface ToggleGroupState extends Omit<FormFieldControlProps, 'filled'> {
  /**
   * The group value: a text (`null`, `undefined` and, in single mode, `''` mean none) while single, a list of
   * texts in the order they were pressed while `multiple`. A value of the other shape presses nothing and is never
   * rewritten by the machine; see {@link isToggleGroupValueShapeValid}.
   */
  readonly value?: string | readonly string[] | null | undefined;
  /** Several Toggles can be pressed; the group is a `group` and the value a list. @defaultValue false */
  readonly multiple?: boolean | undefined;
  /** A user press cannot leave the group with nothing pressed. @defaultValue false */
  readonly disallowEmpty?: boolean | undefined;
  /** The Toggles in document order. */
  readonly items: readonly ToggleGroupItem[];
  /** The axis of the arrow keys. @defaultValue 'horizontal' */
  readonly orientation?: ToggleGroupOrientation | undefined;
  /** Whether the arrows wrap from the last Toggle to the first and back. @defaultValue true */
  readonly loop?: boolean | undefined;
  /** `true` once the Toggles registered; before that no Toggle renders a `tabindex`. @defaultValue false */
  readonly mounted?: boolean | undefined;
  /** The author's `aria-label`. It names the group when no Label does. */
  readonly ariaLabel?: string | undefined;
  /** The id (or ids) of the element that names the group. It wins over the Label of the field. */
  readonly ariaLabelledBy?: string | undefined;
}

/** The events the adapter sends to {@link transitionToggleGroup}. */
export type ToggleGroupEvent =
  | {
      /** The user pressed a Toggle (click, Enter or Space). */
      readonly type: 'TOGGLE.PRESS';
      /** The value of the Toggle. */
      readonly value: string | undefined;
      /** The click event. */
      readonly event: Event;
    }
  | {
      /** A key moved focus to another enabled Toggle. */
      readonly type: 'TOGGLE.NAVIGATE';
      /** The value of the Toggle to focus. */
      readonly value: string;
      /** The key event. */
      readonly event: Event;
    };

/** What the adapter does after an event. A missing key means nothing to do. */
export interface ToggleGroupTransition {
  /**
   * The new group value after a press: a text or `null` while single, a list while `multiple`. The key is absent
   * (`'value' in transition` is `false`) when the press changes nothing; report no change then.
   */
  readonly value?: string | null | readonly string[];
  /** Move focus to the Toggle with this value. */
  readonly focus?: string;
}

/** One handled key of the keymap. */
export interface ToggleGroupKeyBinding {
  /** The keys. */
  readonly keys: readonly string[];
  /** The `key` text of the matching row of the meta keyboard table. */
  readonly row: string;
}

/** Props of the root part. Absent keys are `undefined`. */
export interface ToggleGroupRootProps {
  /** The `cck-toggle-group` block class. */
  readonly class: string;
  /** `'radiogroup'`, or `'group'` while `multiple`. */
  readonly role: 'radiogroup' | 'group';
  /** The author's id, or the control id inside a field. */
  readonly id?: string | undefined;
  /** The author's label. */
  readonly 'aria-label'?: string | undefined;
  /** The author's ids, else the id of the Label of the field. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The author's ids first, then the hint ids, then the error ids. */
  readonly 'aria-describedby'?: string | undefined;
  /** The orientation; only on the `radiogroup` (not supported on `group`). */
  readonly 'aria-orientation'?: ToggleGroupOrientation | undefined;
  /** `'true'` while required; only on the `radiogroup`. */
  readonly 'aria-required'?: 'true' | undefined;
  /** `'true'` while disabled, by the group or by its field. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** `'true'` only while invalid and (touched or submitted); only on the `radiogroup`. */
  readonly 'aria-invalid'?: 'true' | undefined;
  /** Always set: `horizontal` or `vertical`. */
  readonly 'data-orientation': ToggleGroupOrientation;
  /** Present (empty) while `multiple`. */
  readonly 'data-multiple'?: '' | undefined;
  /** Present (empty) while disabled, by the group or by its field. */
  readonly 'data-disabled'?: '' | undefined;
  /** Present (empty) while required, by the group or by its field. */
  readonly 'data-required'?: '' | undefined;
  /** Present (empty) only while invalid and (touched or submitted), as `aria-invalid`. */
  readonly 'data-invalid'?: '' | undefined;
  /**
   * Sends `TOGGLE.NAVIGATE` for a handled key and prevents its default; an arrow of the other axis, a key with
   * Ctrl, Meta or Alt, a prevented key and a key during composition are left alone.
   *
   * @param event - The keydown that reached the root.
   * @param current - The value of the Toggle that has focus; `undefined` when focus is not on a registered Toggle.
   */
  readonly onKeyDown: (event: KeyboardEvent, current: string | undefined) => void;
}

/** What the group gives one Toggle. Absent keys are `undefined`. */
export interface ToggleGroupToggleFacts {
  /** Whether the group value holds the Toggle's value. */
  readonly pressed: boolean;
  /** Native `disabled`: the group's or the Toggle's own. */
  readonly disabled?: true | undefined;
  /** `'radio'` while single: the Toggle then reports `aria-checked` and no `aria-pressed`. */
  readonly role?: 'radio' | undefined;
  /** `0` on the single tab stop, `-1` on the other Toggles, absent before mount. */
  readonly tabIndex?: 0 | -1 | undefined;
}

/** What `getToggleGroupProps` returns. */
export interface ToggleGroupParts {
  /** The root props. */
  readonly root: ToggleGroupRootProps;
  /** The facts for one registered Toggle. */
  readonly toggle: (item: ToggleGroupItem) => ToggleGroupToggleFacts;
  /** The hidden native inputs: one per pressed value; one empty required input while required and empty. */
  readonly formInput: FormHiddenInputProps;
  /** Whether the group is named by `aria-label`, `aria-labelledby` or a Label of its field. */
  readonly named: boolean;
  /**
   * What the group reports to its FormField: the effective id and facts, `filled` = a Toggle is pressed,
   * `invalid` = the `invalid` fact or required with nothing pressed, and `group`.
   */
  readonly control: FormFieldControlState;
}
