import type { ToggleGroupToggleFacts } from '../toggle-group';

/** Inputs of `getToggleProps`. */
export interface ToggleProps {
  /** Whether the root is a native `button` or another element the author chose. */
  readonly element: 'button' | 'other';
  /** Whether the Toggle is pressed. Ignored inside a group. @defaultValue false */
  readonly pressed?: boolean | undefined;
  /** Whether the Toggle is disabled. @defaultValue false */
  readonly disabled?: boolean | undefined;
  /** What the enclosing Toggle group gives this Toggle (`toggle(item)` of the group); the group owns the state. */
  readonly group?: ToggleGroupToggleFacts | undefined;
}

/** Props of the root part. Absent keys are `undefined`. */
export interface ToggleRootProps {
  /** The `cck-toggle` block class. */
  readonly class: string;
  /** `'radio'` inside a single Toggle group; absent otherwise (a button has its own role). */
  readonly role?: 'radio' | undefined;
  /** `'true'` or `'false'`, always written; absent inside a single group (`aria-checked` is used). */
  readonly 'aria-pressed'?: 'true' | 'false' | undefined;
  /** `'true'` or `'false'` inside a single group only. */
  readonly 'aria-checked'?: 'true' | 'false' | undefined;
  /** Native `disabled` of a button. */
  readonly disabled?: true | undefined;
  /** `'true'` while a non-button element is disabled. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** The tab stop the group gives, or `-1` on a disabled non-button element. */
  readonly tabIndex?: 0 | -1 | undefined;
  /** Present (empty) while pressed. */
  readonly 'data-pressed'?: '' | undefined;
  /** Present (empty) while disabled. */
  readonly 'data-disabled'?: '' | undefined;
}
