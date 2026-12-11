import { h, type VNode } from 'vue';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../index';

export { mountView } from '../../internal/tests/mount-helpers';

/** The options of {@link groupView}. */
export interface GroupViewOptions {
  /** Props and listeners of the group. */
  readonly group?: Record<string, unknown>;
  /** The values of the Toggles that are disabled. */
  readonly disabled?: readonly string[];
  /** The values of the Toggles, in order. */
  readonly values?: readonly string[];
}

const LABELS: Readonly<Record<string, string>> = { left: 'Left', center: 'Center', right: 'Right' };

/** A group of Toggles named by `aria-label`, with a button before and after it. */
export function groupView(options: GroupViewOptions = {}): () => VNode[] {
  const values = options.values ?? ['left', 'center', 'right'];
  return () => [
    h('button', 'before'),
    h(ToggleGroup, { 'aria-label': 'Alignment', ...options.group }, () =>
      values.map((value) =>
        h(Toggle, { key: value, value, disabled: options.disabled?.includes(value) }, () => LABELS[value] ?? value),
      ),
    ),
    h('button', 'after'),
  ];
}
