import type { ComponentMeta } from '@cocokits/shared';

/**
 * Toast meta: data for tests and docs, never read at runtime. APG has no toast pattern, so no link is given; the
 * guidance is WCAG 2.2.1 (pause) and 4.1.3 (status messages).
 */
export const toastMeta: ComponentMeta<'viewport' | 'root' | 'icon' | 'title' | 'description' | 'action' | 'close'> = {
  dataAttrs: {
    viewport: [],
    root: ['data-state', 'data-type', 'data-limited'],
    icon: [],
    title: [],
    description: [],
    action: [],
    close: [],
  },
  dataAttrDetails: {
    'data-state': {
      values: ['open', 'closed'],
      default: 'open',
      setWhen: 'Always set: `open` while the toast is shown, `closed` during its exit animation.',
    },
    'data-type': {
      values: ['info', 'success', 'warning', 'error'],
      setWhen: 'Set when the toast has a `type`; it names the kind of message.',
    },
    'data-limited': {
      setWhen:
        'Present while the toast is over the limit of shown toasts. The toast is then also `hidden` and `inert`.',
    },
  },
  roles: {
    viewport: 'region',
    root: 'dialog',
    icon: null,
    title: null,
    description: null,
    action: 'button',
    close: 'button',
  },
  keyboard: [
    {
      key: 'F8 (the `hotkey`)',
      context: 'anywhere, while a toast is open',
      action: 'Moves focus to the viewport and stops the timers. It does nothing when no toast is open.',
    },
    {
      key: 'Tab / Shift+Tab',
      context: 'viewport, toast',
      action:
        'Moves to the next or previous focusable element: each shown toast, its action, its close, newest first. ' +
        'Leaving the viewport lets the timers run again.',
    },
    {
      key: 'Escape',
      context: 'toast or an element in it',
      action: 'Closes that toast only. A dialog around it stays open.',
    },
    { key: 'Enter / Space', context: 'action', action: 'Native. Runs the action, then closes the toast.' },
    { key: 'Enter / Space', context: 'close', action: 'Native. Closes the toast.' },
  ],
  defaultElements: {
    viewport: 'div',
    root: 'div',
    icon: 'span',
    title: 'div',
    description: 'div',
    action: 'button',
    close: 'button',
  },
  form: 'None: Toast is not a form control.',
};
