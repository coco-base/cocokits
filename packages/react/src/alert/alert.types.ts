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
   * When not set, the part renders its own element: a `span` for the icon and a `div` for the others.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<AlertRenderProps, AlertState> | undefined;
}

/** Props of {@link Alert.Root}. Native `div` props pass through, and `ref` reaches the element. */
export interface AlertRootProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'role'>, AlertPartBase {
  /**
   * The role of the box. The default makes a screen reader read the box at once; pick `'status'` for a message that
   * can wait.
   *
   * @defaultValue 'alert'
   */
  readonly role?: AlertRole | undefined;
  /**
   * The parts of the Alert: an icon, a content part with the title and the description, and optional actions. When not set, the part is empty.
   *
   * @example
   * <Alert.Root><Alert.Content>...</Alert.Content></Alert.Root>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of {@link Alert.Icon}. Holds the written icon before the text; it is always `aria-hidden`. A `span`. */
export interface AlertIconProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AlertPartBase {
  /**
   * The icon, usually an `SvgIcon`. When not set, the part is empty.
   *
   * @example
   * <Alert.Icon><SvgIcon iconName="info" /></Alert.Icon>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of {@link Alert.Content}. Wraps the title, the description and, when written inside it, the actions. */
export interface AlertContentProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {
  /**
   * The title, the description and, when they sit under the text, the actions. When not set, the part is empty.
   *
   * @example
   * <Alert.Content><Alert.Title>Saved</Alert.Title></Alert.Content>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of {@link Alert.Title}. The short line that says what happened. A `div`: use `render` for a heading. */
export interface AlertTitleProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {
  /**
   * The short line that says what happened. When not set, the part is empty.
   *
   * @example
   * <Alert.Title>Saved</Alert.Title>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of {@link Alert.Description}. The longer text; it may hold a list or links. */
export interface AlertDescriptionProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {
  /**
   * The longer text. It may hold a list or links. When not set, the part is empty.
   *
   * @example
   * <Alert.Description>Your changes are stored.</Alert.Description>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of {@link Alert.Actions}. Holds the written buttons or links. */
export interface AlertActionsProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AlertPartBase {
  /**
   * Your buttons or links. When not set, the part is empty.
   *
   * @example
   * <Alert.Actions><Button>Undo</Button></Alert.Actions>
   * @cckSemantic alert.default
   */
  readonly children?: ReactNode | undefined;
}
