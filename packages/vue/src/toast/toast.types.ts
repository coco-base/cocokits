import type { Component, ComputedRef } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { ToastLabels, ToastManager, ToastObject } from '@cocokits/machines/toast';

export type {
  ToastActionOptions,
  ToastAddOptions,
  ToastLabels,
  ToastManager,
  ToastObject,
  ToastPriority,
  ToastType,
  ToastUpdateOptions,
} from '@cocokits/machines/toast';

/** The props every part that renders an element shares. */
export interface ToastPartBaseProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * Holds the toasts of one stack and their timers. It renders no element, so put it once around the page, with a
 * `ToastViewport` inside.
 *
 * Toasts are drawn in the top layer. The layer follows the modal dialog that holds focus, so a toast opened over a
 * dialog can be used. Nothing renders on the server: toasts start after the page mounted.
 *
 * @example
 * <ToastProvider>
 *   <App />
 *   <ToastViewport />
 * </ToastProvider>
 *
 * @cckPart provider
 * @cckSemantic none
 * @cckParity Not available in every framework.
 */
export interface ToastProviderProps {
  /**
   * How many toasts are shown at once. The oldest ones over the limit are hidden and show again when a newer one
   * goes. When not set, it takes the value of `provideToastConfig`, then of the app-wide `toast` config.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   * @defaultValue 3
   */
  readonly limit?: number | undefined;
  /**
   * How long a toast stays, in milliseconds, when it sets no `duration` of its own. `0` keeps it until it is closed.
   * When not set, it takes the value of `provideToastConfig`, then of the app-wide `toast` config.
   *
   * @remarks A number below 0 works like `0`.
   * @cckSemantic none
   * @cckParity Not available in every framework.
   * @defaultValue 5000
   */
  readonly duration?: number | undefined;
  /**
   * A manager from `createToastManager()`, so code outside components can open, change and close the toasts of this
   * Provider. Calls made before the Provider mounted are kept and run when it mounts. When not set, only
   * `useToastManager()` reaches the toasts.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly toastManager?: ToastManager | undefined;
}

/**
 * The region that holds the toasts. Focus reaches it with the hotkey. Without content it draws every toast with an
 * icon, a title, a description, an action and a close button.
 *
 * To draw your own, write a `ToastRoot` for each toast of `useToastManager().toasts`.
 *
 * @example
 * <ToastViewport />
 *
 * @cckPart viewport
 * @cckSemantic none
 * @cckParity Not available in every framework.
 */
export interface ToastViewportProps extends ToastPartBaseProps {
  /**
   * The keys that move focus to the viewport while a toast is open. Every entry must hold at once. `[]` turns the
   * hotkey off.
   *
   * When not set, it takes the value of `provideToastConfig`, then of the app-wide `toast` config.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   * @defaultValue ['F8']
   */
  readonly hotkey?: readonly string[] | undefined;
  /**
   * The built-in texts. A text you leave out takes the value of `provideToastConfig`, then of the app-wide `toast`
   * config, then its default.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   * @defaultValue \{ close: 'Close', viewport: (hotkey) =\> 'Notifications (' + hotkey + ')' \}
   */
  readonly labels?: Partial<ToastLabels> | undefined;
}

/**
 * One toast. Write it inside the viewport for each toast of `useToastManager().toasts`, with the parts of the toast
 * inside it.
 *
 * It is named by its title, or by its description when it has no title. Your own `aria-labelledby` and
 * `aria-describedby` win over them.
 *
 * @example
 * <!-- A component inside <ToastProvider>. -->
 * <script setup lang="ts">
 * import {
 *   ToastAction,
 *   ToastClose,
 *   ToastDescription,
 *   ToastIcon,
 *   ToastRoot,
 *   ToastTitle,
 *   ToastViewport,
 *   useToastManager,
 * } from '@cocokits/vue/toast';
 *
 * const { toasts } = useToastManager();
 * </script>
 *
 * <template>
 *   <ToastViewport>
 *     <ToastRoot v-for="toast in toasts" :key="toast.id" :toast="toast">
 *       <ToastIcon />
 *       <ToastTitle />
 *       <ToastDescription />
 *       <ToastAction />
 *       <ToastClose />
 *     </ToastRoot>
 *   </ToastViewport>
 * </template>
 *
 * @cckPart root
 * @cckSemantic none
 * @cckParity Not available in every framework.
 */
export interface ToastRootProps extends ToastPartBaseProps {
  /**
   * The toast this root draws, from `useToastManager().toasts`.
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  readonly toast: ToastObject;
}

/**
 * The icon before the text. Without content it shows the registered icon named by the `icon` of the toast, and it
 * renders nothing when the toast has none. Screen readers skip it, so the meaning must be in the text.
 *
 * @example
 * <ToastIcon />
 *
 * @cckPart icon
 */
export type ToastIconProps = ToastPartBaseProps;

/**
 * The short name of the message. Without content it shows the title of the toast, and it renders nothing when the
 * toast has none.
 *
 * @example
 * <ToastTitle />
 *
 * @cckPart title
 */
export type ToastTitleProps = ToastPartBaseProps;

/**
 * The text of the message. Without content it shows the description of the toast, and it renders nothing when the
 * toast has none.
 *
 * @example
 * <ToastDescription />
 *
 * @cckPart description
 */
export type ToastDescriptionProps = ToastPartBaseProps;

/**
 * The one thing the user can do about the message. Without content it shows the action label of the toast, and it
 * renders nothing when the toast has no action. A press runs the action's `onClick`, then closes the toast.
 *
 * @example
 * <ToastAction />
 *
 * @cckPart action
 */
export type ToastActionProps = ToastPartBaseProps;

/**
 * Closes the toast. Without content it shows the `close` icon. Name a button with your own content with `aria-label`.
 *
 * @example
 * <ToastClose />
 *
 * @cckPart close
 */
export type ToastCloseProps = ToastPartBaseProps;

/** What {@link useToastManager} returns: the manager and the toasts of the Provider. */
export interface UseToastManagerResult extends ToastManager {
  /** The toasts of the Provider, newest first. A toast that closes stays in the list until its exit animation ends. */
  readonly toasts: ComputedRef<readonly ToastObject[]>;
}
