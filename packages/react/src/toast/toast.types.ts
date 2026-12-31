import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type {
  ToastActionOptions,
  ToastAddOptions,
  ToastLabels,
  ToastManager,
  ToastObject,
  ToastPriority,
  ToastType,
  ToastUpdateOptions,
} from '@cocokits/machines/toast';
import type { RenderProp } from '../internal/render-element';

export type {
  ToastActionOptions,
  ToastAddOptions,
  ToastLabels,
  ToastManager,
  ToastObject,
  ToastPriority,
  ToastType,
  ToastUpdateOptions,
};

/** The state of every Toast part that the function form of `render` receives. */
export interface ToastState {
  /** Whether the toast is open: `false` while its exit animation runs. */
  readonly open: boolean;
  /** Whether the toast is over the limit, so it is hidden. */
  readonly limited: boolean;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface ToastRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-state` and `data-type`. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** The type of a Toast part: a function component with a `displayName`. */
export interface ToastPart<P> {
  (props: P): ReactElement | null;
  displayName: string;
}

/**
 * The config of the Toast: the defaults that every toast below a provider takes for the props it does not set. The
 * keys are props of `Toast.Provider` (`duration`, `limit`) and `Toast.Viewport` (`hotkey`, `labels`) and mean the
 * same there.
 */
export interface ToastConfig {
  /**
   * How long a toast stays, in milliseconds, when it sets no `duration` of its own. `0` keeps it until it is closed. A
   * number below 0 works like `0`.
   *
   * @defaultValue 5000
   */
  readonly duration?: number | undefined;
  /**
   * How many toasts are shown at once. The oldest ones over the limit are hidden and show again when a newer one
   * goes.
   *
   * @defaultValue 3
   */
  readonly limit?: number | undefined;
  /**
   * The keys that move focus to the viewport while a toast is open. Every entry must hold at once: a
   * `KeyboardEvent.code` such as `'F8'`, or the name of a modifier (`'altKey'`, `'ctrlKey'`, `'metaKey'`,
   * `'shiftKey'`). `[]` turns the hotkey off.
   *
   * @defaultValue ['F8']
   */
  readonly hotkey?: readonly string[] | undefined;
  /**
   * The built-in texts: `close` names the close button, and `viewport` is a function of the hotkey that names the
   * viewport.
   *
   * @remarks A text you leave out keeps its default. The function gets the hotkey written for people, such as `F8`.
   * @defaultValue \{ close: 'Close', viewport: (hotkey) =\> 'Notifications (' + hotkey + ')' \}
   */
  readonly labels?: Partial<ToastLabels> | undefined;
}

/** Props of {@link ToastProvider}. The Provider renders no element. It holds the toasts and their timers. */
export interface ToastProviderProps {
  /**
   * The page, with a `Toast.Viewport` somewhere inside. The Provider renders no element around it. When not set,
   * nothing renders.
   *
   * @example
   * <Toast.Provider>
   *   <App />
   *   <Toast.Viewport />
   * </Toast.Provider>
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly children?: ReactNode | undefined;
  /**
   * How many toasts are shown at once. When not set, it takes the value of the `ToastConfigProvider` around it, then
   * of the app-wide `toast` config.
   *
   * @defaultValue 3
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly limit?: number | undefined;
  /**
   * How long a toast stays, in milliseconds, when it sets no `duration` of its own. `0` keeps it until it is closed.
   * When not set, it takes the value of the `ToastConfigProvider` around it, then of the app-wide `toast` config.
   *
   * @remarks A number below 0 works like `0`.
   * @defaultValue 5000
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly duration?: number | undefined;
  /**
   * A manager from `createToastManager()`, so code outside components can open, change and close the toasts of this
   * Provider. When not set, only code inside the Provider can. Calls made before the Provider mounted run when it mounts.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly toastManager?: ToastManager | undefined;
}

/** Props of the {@link ToastViewport}. */
export interface ToastViewportProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The toasts, written as `Toast.Root` parts for each toast of `useToastManager().toasts`. When not set, the
   * viewport draws every toast with an icon, a title, a description, an action and a close button.
   *
   * @example
   * // Inside a component below <Toast.Provider>.
   * const { toasts } = Toast.useToastManager();
   * return (
   *   <Toast.Viewport>
   *     {toasts.map((toast) => (
   *       <Toast.Root key={toast.id} toast={toast}>
   *         <Toast.Title />
   *         <Toast.Description />
   *         <Toast.Close />
   *       </Toast.Root>
   *     ))}
   *   </Toast.Viewport>
   * );
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly children?: ReactNode | undefined;
  /**
   * The keys that move focus to the viewport while a toast is open. When not set, it takes the value of the
   * `ToastConfigProvider` around it, then of the app-wide `toast` config.
   *
   * @remarks Every entry must hold at once: a `KeyboardEvent.code`, or the name of a modifier. `[]` turns the hotkey off.
   * @defaultValue ['F8']
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly hotkey?: readonly string[] | undefined;
  /**
   * The built-in texts. A text you leave out takes the value of the `ToastConfigProvider` around it, then of the
   * app-wide `toast` config, then its default.
   *
   * @defaultValue \{ close: 'Close', viewport: (hotkey) =\> 'Notifications (' + hotkey + ')' \}
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly labels?: Partial<ToastLabels> | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<div>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastViewportState> | undefined;
}

/** The state of the viewport that the function form of `render` receives. */
export interface ToastViewportState {
  /** How many toasts are open. */
  readonly count: number;
}

/** Props of the {@link ToastRoot}. */
export interface ToastRootProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The toast this root draws, from `useToastManager().toasts`.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly toast: ToastObject;
  /**
   * The parts of the toast. When not set, the root is empty.
   *
   * @example
   * <Toast.Root toast={toast}>
   *   <Toast.Title />
   *   <Toast.Description />
   *   <Toast.Close />
   * </Toast.Root>
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<div>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastState> | undefined;
}

/** Props of the {@link ToastIcon}. */
export interface ToastIconProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * The content of the icon. When not set, it shows the registered icon named by the `icon` of the toast, and the
   * part renders nothing when the toast has none.
   *
   * @example
   * <Toast.Icon><SvgIcon iconName="check" /></Toast.Icon>
   * @cckSemantic toast.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<span>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastState> | undefined;
}

/** Props of the {@link ToastTitle}; {@link ToastDescriptionProps} are the same. */
export interface ToastTitleProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The text. When not set, the part shows the title (or the description) of the toast and renders nothing when the
   * toast has none.
   *
   * @example
   * <Toast.Title>Saved</Toast.Title>
   * @cckSemantic toast.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<div>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastState> | undefined;
}

/** Props of the {@link ToastDescription}: the same as {@link ToastTitleProps}. */
export type ToastDescriptionProps = ToastTitleProps;

/** Props of the {@link ToastAction}. */
export interface ToastActionProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The label of the button. When not set, it shows the `actionProps.label` of the toast, and the part renders
   * nothing when the toast has no action.
   *
   * @example
   * <Toast.Action>Undo</Toast.Action>
   * @cckSemantic toast.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element.
   *
   * That element then gets `role="button"`, `tabindex="0"` and activation by Enter and Space, and no `type`. In
   * development, a tag that does not match logs an error.
   *
   * @defaultValue true
   * @cckSemantic none
   * @cckParity Tells the part what element `render` produces.
   */
  readonly nativeButton?: boolean | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<button>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastState> | undefined;
}

/** Props of the {@link ToastClose}. */
export interface ToastCloseProps extends Omit<ComponentPropsWithRef<'button'>, 'color'> {
  /**
   * The content of the button. When not set, it shows the `close` icon. The button is named by `labels.close`, or by
   * an `aria-label` that you write.
   *
   * @example
   * <Toast.Close aria-label="Dismiss">x</Toast.Close>
   * @cckSemantic toast.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element.
   *
   * That element then gets `role="button"`, `tabindex="0"` and activation by Enter and Space, and no `type`. In
   * development, a tag that does not match logs an error.
   *
   * @defaultValue true
   * @cckSemantic none
   * @cckParity Tells the part what element `render` produces.
   */
  readonly nativeButton?: boolean | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders a `<button>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ToastRenderProps, ToastState> | undefined;
}

/** What {@link useToastManager} returns: the manager and the toasts of the Provider. */
export interface UseToastManagerResult extends ToastManager {
  /** The toasts of the Provider, newest first. A toast that closes stays in the list until its exit animation ends. */
  readonly toasts: readonly ToastObject[];
}
