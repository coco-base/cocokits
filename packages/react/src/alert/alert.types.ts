import type { ComponentPropsWithRef, HTMLAttributes, ReactNode, RefCallback } from 'react';
import type { AlertRole } from '@cocokits/machines/alert';
import type { RenderProp } from '../internal/render-element';

export type { AlertRole };

/** The state of an Alert part that the function form of `render` receives. The Alert has no state. */
export type AlertState = Readonly<Record<string, never>>;

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part.
 * Pass all of them, `ref` and `children` included, to one element.
 */
export interface AlertRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
  /** Any `data-*` attribute, such as the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part and the `ref` of the rendered element. */
  readonly ref: RefCallback<HTMLElement>;
  /** The children of the part, as you wrote them. */
  readonly children: ReactNode;
}

/** The props every part shares. `ref` reaches the element, and the author's class is kept next to the part class. */
interface AlertPartBase {
  /**
   * Replaces the element of the part. Pass an element, or a function of the merged props and the {@link AlertState}.
   * The function must pass all props on, `ref` and `children` included, to one element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<AlertRenderProps, AlertState> | undefined;
}

/** Props of {@link Alert.Root}. Native `div` props pass through, and `ref` reaches the element. */
export interface AlertRootProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'role'>, AlertPartBase {
  /**
   * The role of the box. `'alert'` is read at once when the box is inserted or its text changes: use it for an
   * error, a warning or a result the user must not miss. `'status'` is polite: use it for a message that can wait,
   * and keep the box mounted while its text changes. `'none'` renders no role: use it for text that never changes
   * or for an Alert inside another live region.
   *
   * @default 'alert'
   */
  readonly role?: AlertRole | undefined;
}

/** Props of {@link Alert.Icon}. Holds the written icon before the text; it is always `aria-hidden`. A `span`. */
export interface AlertIconProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AlertPartBase {}

/** Props of {@link Alert.Content}. Wraps the title, the description and, when written inside it, the actions. */
export interface AlertContentProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {}

/** Props of {@link Alert.Title}. The short line that says what happened. A `div`: use `render` for a heading. */
export interface AlertTitleProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {}

/** Props of {@link Alert.Description}. The longer text; it may hold a list or links. */
export interface AlertDescriptionProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {}

/** Props of {@link Alert.Actions}. Holds the written buttons or links. */
export interface AlertActionsProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {}
