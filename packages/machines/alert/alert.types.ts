/**
 * The role of the alert root.
 *
 * @cckValue alert - Urgent: read at once when the box is inserted or its text changes. This is the default.
 * @cckValue status - Not urgent: a polite live region. Keep it mounted and change its text.
 * @cckValue none - No role: text that never changes, or a box inside another live region.
 */
export type AlertRole = 'alert' | 'status' | 'none';

/** Input of `getAlertProps`. */
export interface AlertProps {
  /** The role of the root. Defaults to `'alert'`. */
  readonly role?: AlertRole;
}

/** Props of the root part. */
export interface AlertRootPartProps {
  /** The `cck-alert` block class. */
  readonly class: string;
  /** The live-region role; left out for `'none'`. */
  readonly role?: Exclude<AlertRole, 'none'>;
}

/** Props of the icon part. */
export interface AlertIconPartProps {
  /** The `cck-alert__icon` class. */
  readonly class: string;
  /** Always `'true'`: the meaning is in the text. */
  readonly 'aria-hidden': 'true';
}

/** Props of a part that has only a class. */
export interface AlertPartProps {
  /** The part class. */
  readonly class: string;
}

/** What `getAlertProps` returns. */
export interface AlertParts {
  /** The root props. */
  readonly root: AlertRootPartProps;
  /** The icon props. */
  readonly icon: AlertIconPartProps;
  /** The content props. */
  readonly content: AlertPartProps;
  /** The title props. */
  readonly title: AlertPartProps;
  /** The description props. */
  readonly description: AlertPartProps;
  /** The actions props. */
  readonly actions: AlertPartProps;
}
