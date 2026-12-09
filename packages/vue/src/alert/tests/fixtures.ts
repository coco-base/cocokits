import { h, type VNode } from 'vue';
import { AlertActions, AlertContent, AlertDescription, AlertIcon, AlertRoot, AlertTitle } from '../index';

export { mountView, pick, view } from '../../internal/tests/mount-helpers';

/** An Alert with all six parts, the actions inside the content and at the end of the row. */
export function fullAlert(role?: 'alert' | 'status' | 'none'): VNode {
  return h(AlertRoot, { id: 'root', role, class: 'mine', 'aria-label': 'Note' }, () => [
    h(AlertIcon, { id: 'icon' }, () => h('svg', { width: 8, height: 8 })),
    h(AlertContent, { id: 'content' }, () => [
      h(AlertTitle, { id: 'title' }, () => 'Saved'),
      h(AlertDescription, { id: 'description' }, () => 'Your changes are stored.'),
      h(AlertActions, { id: 'actions-in' }, () => h('button', 'Undo')),
    ]),
    h(AlertActions, { id: 'actions-end' }, () => h('button', 'Close')),
  ]);
}
