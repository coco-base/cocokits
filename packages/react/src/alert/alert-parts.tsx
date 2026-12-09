'use client';

import type { ReactElement } from 'react';
import type {
  AlertActionsProps,
  AlertContentProps,
  AlertDescriptionProps,
  AlertIconProps,
  AlertRootProps,
  AlertTitleProps,
} from './alert.types';
import { useAlertPart } from './use-alert-part';

/** The shape of every part: a function with a `displayName`. */
export interface AlertPart<P> {
  (props: P): ReactElement;
  displayName: string;
}

function AlertRootImpl({ role, ...props }: AlertRootProps): ReactElement {
  return useAlertPart('root', 'div', props, role);
}

/**
 * The message box. It renders a `<div>` with the role that `role` says: `alert` by default, `status` or none.
 * Nothing pops up, closes by itself or takes focus; the author renders and removes the box.
 *
 * @example
 * <Alert.Root>
 *   <Alert.Icon><SvgIcon iconName="info" /></Alert.Icon>
 *   <Alert.Content>
 *     <Alert.Title>Saved</Alert.Title>
 *     <Alert.Description>Your changes are stored.</Alert.Description>
 *     <Alert.Actions><Button>Undo</Button></Alert.Actions>
 *   </Alert.Content>
 * </Alert.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered div.
 */
export const AlertRoot: AlertPart<AlertRootProps> = Object.assign(AlertRootImpl, { displayName: 'Alert.Root' });

function AlertIconImpl(props: AlertIconProps): ReactElement {
  return useAlertPart('icon', 'span', props);
}

/**
 * Holds the written icon before the text. It is always `aria-hidden="true"`, so the meaning must be in the text.
 * It renders a `<span>`.
 *
 * @example
 * <Alert.Icon><SvgIcon iconName="info" /></Alert.Icon>
 * @cckPart icon
 * @param props - The Icon props.
 * @returns The rendered span.
 */
export const AlertIcon: AlertPart<AlertIconProps> = Object.assign(AlertIconImpl, { displayName: 'Alert.Icon' });

function AlertContentImpl(props: AlertContentProps): ReactElement {
  return useAlertPart('content', 'div', props);
}

/**
 * Wraps the title, the description and, when written inside it, the actions under the text. It renders a `<div>`.
 *
 * @example
 * <Alert.Content>...</Alert.Content>
 * @cckPart content
 * @param props - The Content props.
 * @returns The rendered div.
 */
export const AlertContent: AlertPart<AlertContentProps> = Object.assign(AlertContentImpl, {
  displayName: 'Alert.Content',
});

function AlertTitleImpl(props: AlertTitleProps): ReactElement {
  return useAlertPart('title', 'div', props);
}

/**
 * The short line that says what happened. It renders a `<div>`, because a heading level cannot be guessed: write
 * `render={<h3 />}` for a heading.
 *
 * @example
 * <Alert.Title render={<h3 />}>Payment failed</Alert.Title>
 * @cckPart title
 * @param props - The Title props.
 * @returns The rendered div.
 */
export const AlertTitle: AlertPart<AlertTitleProps> = Object.assign(AlertTitleImpl, { displayName: 'Alert.Title' });

function AlertDescriptionImpl(props: AlertDescriptionProps): ReactElement {
  return useAlertPart('description', 'div', props);
}

/**
 * The longer text. It may hold a list or links. It renders a `<div>`.
 *
 * @example
 * <Alert.Description>Update your card to go on.</Alert.Description>
 * @cckPart description
 * @param props - The Description props.
 * @returns The rendered div.
 */
export const AlertDescription: AlertPart<AlertDescriptionProps> = Object.assign(AlertDescriptionImpl, {
  displayName: 'Alert.Description',
});

function AlertActionsImpl(props: AlertActionsProps): ReactElement {
  return useAlertPart('actions', 'div', props);
}

/**
 * Holds the written buttons or links. Put it inside `Alert.Content` for actions under the text, or as a child of the
 * root for actions at the end of the row. It renders a `<div>`.
 *
 * @example
 * <Alert.Actions><Button>Undo</Button></Alert.Actions>
 * @cckPart actions
 * @param props - The Actions props.
 * @returns The rendered div.
 */
export const AlertActions: AlertPart<AlertActionsProps> = Object.assign(AlertActionsImpl, {
  displayName: 'Alert.Actions',
});
