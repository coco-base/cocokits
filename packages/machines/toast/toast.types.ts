/**
 * The kind of message. It sets `data-type`, which a theme draws.
 *
 * @cckValue info - A neutral message.
 * @cckValue success - Something worked.
 * @cckValue warning - Something needs attention.
 * @cckValue error - Something failed.
 */
export type ToastType = 'info' | 'success' | 'warning' | 'error';

/**
 * How urgent the message is for a screen reader.
 *
 * @cckValue low - Read when the reader is idle (`aria-live="polite"`).
 * @cckValue high - Read at once (`aria-live="assertive"`).
 */
export type ToastPriority = 'low' | 'high';

/** The one action a toast offers. */
export interface ToastActionOptions {
  /** The text of the action button. */
  readonly label: string;
  /**
   * What the action does, said in a sentence. A screen reader reads it with the message, so a user who misses the
   * toast knows another way to do it. Leave it out when the page offers the action elsewhere.
   */
  readonly altText?: string | undefined;
  /** Runs when the action is pressed, before the toast closes. */
  readonly onClick?: (() => void) | undefined;
}

/** What `add` takes. */
export interface ToastAddOptions<TData = unknown> {
  /** The id of the toast. An id that is open updates that toast in place and restarts its timer. @defaultValue generated on the client */
  readonly id?: string | undefined;
  /** The short name of the message. */
  readonly title?: string | undefined;
  /** The text of the message. */
  readonly description?: string | undefined;
  /** The registered name of an icon shown before the text. */
  readonly icon?: string | undefined;
  /** The kind of message. */
  readonly type?: ToastType | undefined;
  /**
   * How long the toast stays, in milliseconds. `0` keeps it until it is closed. A number below 0 works like `0`.
   *
   * @defaultValue the `duration` of the store
   */
  readonly duration?: number | undefined;
  /** How urgent the message is for a screen reader. @defaultValue 'low' */
  readonly priority?: ToastPriority | undefined;
  /** The one action of the toast. */
  readonly actionProps?: ToastActionOptions | undefined;
  /** Your own value, kept with the toast. */
  readonly data?: TData | undefined;
  /** Called once when the toast starts to close. */
  readonly onClose?: (() => void) | undefined;
  /** Called once when the toast is removed, after its exit animation. */
  readonly onRemove?: (() => void) | undefined;
}

/** What `update` takes: any field of the toast except its id; a field you leave out stays. */
export type ToastUpdateOptions<TData = unknown> = Partial<Omit<ToastAddOptions<TData>, 'id'>>;

/** One toast as the store lists it. */
export interface ToastObject<TData = unknown> extends ToastAddOptions<TData> {
  /** The id of the toast. */
  readonly id: string;
  /** `true` until the toast closes; `false` during its exit animation. */
  readonly open: boolean;
  /** `true` while more toasts are open than the `limit` and this one is among the oldest. */
  readonly limited: boolean;
}

/** What code outside a component needs to open, change and close toasts. */
export interface ToastManager {
  /**
   * Opens a toast.
   *
   * @param options - The toast. An `id` that is open updates that toast.
   * @returns The id of the toast.
   */
  add<TData>(options: ToastAddOptions<TData>): string;
  /**
   * Changes an open toast. A `duration` restarts its timer.
   *
   * @param id - The id of the toast.
   * @param options - The fields to change.
   */
  update<TData>(id: string, options: ToastUpdateOptions<TData>): void;
  /**
   * Closes a toast, or every toast.
   *
   * @param id - The id of the toast; leave it out to close all.
   */
  close(id?: string): void;
}

/** A manager that is not tied to a store yet, so code outside a component can use it before a Provider mounts. */
export interface ToastManagerLink extends ToastManager {
  /**
   * Connects the manager to a store. Calls made before replay in order. Connecting again replaces the target.
   *
   * @param target - The store, or any manager, that does the work.
   * @returns A function that disconnects it.
   */
  attach(target: ToastManager): () => void;
}

/** The built-in texts. */
export interface ToastLabels {
  /** The `aria-label` of the close button. */
  readonly close: string;
  /** The `aria-label` of the viewport; it receives the hotkey written for people, such as `F8`. */
  readonly viewport: (hotkey: string) => string;
}

/** The events the handlers send. */
export type ToastEvent =
  | { readonly type: 'ROOT.ESCAPE'; readonly event: Event }
  | { readonly type: 'ACTION.CLICK'; readonly event: Event }
  | { readonly type: 'CLOSE.CLICK'; readonly event: Event };

/** Inputs of `getToastProps`. */
export interface ToastState {
  /** The toast, from the store. */
  readonly toast: ToastObject;
  /** The keys of the hotkey, written in the label of the viewport. @defaultValue ['F8'] */
  readonly hotkey?: readonly string[] | undefined;
  /** The texts. @defaultValue {@link toastLabels} */
  readonly labels?: ToastLabels | undefined;
  /** Whether a Title is rendered; the root is labeled by it. @defaultValue whether `toast.title` is set */
  readonly hasTitle?: boolean | undefined;
  /** Whether a Description is rendered. @defaultValue whether `toast.description` is set */
  readonly hasDescription?: boolean | undefined;
}

/** Props shared by every part. */
export interface ToastPartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
}

/** Props of the viewport. */
export interface ToastViewportProps extends ToastPartProps {
  /** Always `'region'`. */
  readonly role: 'region';
  /** The text of `labels.viewport` for the hotkey. */
  readonly 'aria-label': string;
  /** Always `-1`: the hotkey moves focus here. */
  readonly tabIndex: -1;
}

/** Props of the root. */
export interface ToastRootProps extends ToastPartProps {
  /** Always `'dialog'`. */
  readonly role: 'dialog';
  /** Always `'false'`: a toast does not trap focus. */
  readonly 'aria-modal': 'false';
  /** Always `0`. */
  readonly tabIndex: 0;
  /** The title id; the description id when there is no title. */
  readonly 'aria-labelledby'?: string | undefined;
  /** The description id, only with a title. */
  readonly 'aria-describedby'?: string | undefined;
  /** `true` while the toast is over the limit (native `hidden`); otherwise absent. */
  readonly hidden?: true | undefined;
  /** `true` while the toast is over the limit; otherwise absent. */
  readonly inert?: true | undefined;
  /** `open` or `closed`. */
  readonly 'data-state': 'open' | 'closed';
  /** The type of the toast, when it has one. */
  readonly 'data-type'?: ToastType | undefined;
  /** `''` while the toast is over the limit; otherwise absent. */
  readonly 'data-limited'?: '' | undefined;
  /** Sends `ROOT.ESCAPE` for Escape, and stops the key so a dialog around the toast stays open. */
  readonly onKeyDown: (event: KeyboardEvent) => void;
}

/** Props of the icon. */
export interface ToastIconProps extends ToastPartProps {
  /** Always `'true'`: the icon is decoration, so the meaning must be in the text. */
  readonly 'aria-hidden': 'true';
}

/** Props of the title or the description. */
export interface ToastTextProps extends ToastPartProps {
  /** `<toast id>-title` or `<toast id>-description`. */
  readonly id: string;
}

/** Props of the action. */
export interface ToastActionProps extends ToastPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** Sends `ACTION.CLICK` unless a consumer handler vetoed the click. */
  readonly onClick: (event: Event) => void;
}

/** Props of the close button. */
export interface ToastCloseProps extends ToastPartProps {
  /** Always `'button'`. */
  readonly type: 'button';
  /** The text of `labels.close`. An adapter leaves it out when the author names the button. */
  readonly 'aria-label': string;
  /** Sends `CLOSE.CLICK` unless a consumer handler vetoed the click. */
  readonly onClick: (event: Event) => void;
}

/** What `getToastProps` returns. */
export interface ToastParts {
  /** The viewport props. */
  readonly viewport: ToastViewportProps;
  /** The root props. */
  readonly root: ToastRootProps;
  /** The icon props. */
  readonly icon: ToastIconProps;
  /** The title props. */
  readonly title: ToastTextProps;
  /** The description props. */
  readonly description: ToastTextProps;
  /** The action props. */
  readonly action: ToastActionProps;
  /** The close props. */
  readonly close: ToastCloseProps;
}
