import { alertAnatomy } from './alert.anatomy';
import type { AlertParts, AlertProps } from './alert.types';

/**
 * Computes the props of every Alert part. Pure.
 *
 * @param props - The role of the root; `'alert'` when omitted.
 * @returns The props of the six parts.
 */
export function getAlertProps(props: AlertProps = {}): AlertParts {
  const { role = 'alert' } = props;
  const { classes } = alertAnatomy;
  return {
    root: role === 'none' ? { class: classes.root } : { class: classes.root, role },
    icon: { class: classes.icon, 'aria-hidden': 'true' },
    content: { class: classes.content },
    title: { class: classes.title },
    description: { class: classes.description },
    actions: { class: classes.actions },
  };
}
