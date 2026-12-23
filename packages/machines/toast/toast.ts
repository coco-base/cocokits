import { dataAttr } from '@cocokits/utils';
import { toastAnatomy } from './toast.anatomy';
import type { ToastEvent, ToastLabels, ToastParts, ToastState } from './toast.types';

/** The built-in texts of a toast. The config key `toast.labels` overrides them. */
export const toastLabels: ToastLabels = {
  close: 'Close',
  viewport: (hotkey) => `Notifications (${hotkey})`,
};

/** The default `duration` (milliseconds a toast stays) and `limit` (toasts shown) of a toast stack. */
export const toastDefaults: { readonly duration: number; readonly limit: number } = { duration: 5000, limit: 3 };

/** The default `hotkey`: the keys that move focus to the viewport. */
export const toastDefaultHotkey: readonly string[] = ['F8'];

/** The modifier properties a hotkey can name, each with the word people read. */
export const toastModifierNames: Readonly<Record<string, string>> = {
  altKey: 'Alt',
  ctrlKey: 'Ctrl',
  metaKey: 'Meta',
  shiftKey: 'Shift',
};

/** Writes a hotkey for people: `['altKey', 'KeyT']` becomes `Alt+T`, `['F8']` stays `F8`. */
function formatHotkey(hotkey: readonly string[]): string {
  return hotkey.map((key) => toastModifierNames[key] ?? key.replace(/^(Key|Digit)/, '')).join('+');
}

/**
 * Computes the props of every Toast part. Pure: no DOM and no timers, the same result on the server and the client.
 *
 * @param state - The toast and the facts the parts need.
 * @param send - Receives the events of the handlers; pass them to the store's `send(id, event)`.
 * @returns The props of the viewport, the root, the icon, the title, the description, the action and the close button.
 */
export function getToastProps(state: ToastState, send: (event: ToastEvent) => void): ToastParts {
  const { classes } = toastAnatomy;
  const { toast } = state;
  const labels = state.labels ?? toastLabels;
  const hasTitle = state.hasTitle ?? toast.title !== undefined;
  const hasDescription = state.hasDescription ?? toast.description !== undefined;
  const titleId = `${toast.id}-title`;
  const descriptionId = `${toast.id}-description`;
  const labelledBy = hasTitle ? titleId : hasDescription ? descriptionId : undefined;
  return {
    viewport: {
      class: classes.viewport,
      role: 'region',
      'aria-label': labels.viewport(formatHotkey(state.hotkey ?? toastDefaultHotkey)),
      tabIndex: -1,
    },
    root: {
      class: classes.root,
      role: 'dialog',
      'aria-modal': 'false',
      tabIndex: 0,
      'aria-labelledby': labelledBy,
      'aria-describedby': hasTitle && hasDescription ? descriptionId : undefined,
      hidden: toast.limited ? true : undefined,
      inert: toast.limited ? true : undefined,
      'data-state': toast.open ? 'open' : 'closed',
      'data-type': toast.type,
      'data-limited': dataAttr(toast.limited),
      onKeyDown: (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
        // Our own preventDefault keeps a native modal dialog around the toast open (cdk dismissal skips it too).
        event.preventDefault();
        send({ type: 'ROOT.ESCAPE', event });
      },
    },
    icon: { class: classes.icon, 'aria-hidden': 'true' },
    title: { class: classes.title, id: titleId },
    description: { class: classes.description, id: descriptionId },
    action: {
      class: classes.action,
      type: 'button',
      onClick: (event) => {
        if (!event.defaultPrevented) send({ type: 'ACTION.CLICK', event });
      },
    },
    close: {
      class: classes.close,
      type: 'button',
      'aria-label': labels.close,
      onClick: (event) => {
        if (!event.defaultPrevented) send({ type: 'CLOSE.CLICK', event });
      },
    },
  };
}
