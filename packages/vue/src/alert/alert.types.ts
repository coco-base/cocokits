import type { Component } from 'vue';
import type { AlertRole as MachineAlertRole } from '@cocokits/machines/alert';
import type { AsTag } from '@cocokits/vue-core';

/**
 * The role of the Alert root.
 *
 * - `'alert'` (default): an error, a warning or a result the user must not miss; read at once when it is inserted
 *   or changed.
 * - `'status'`: a message that is not urgent and appears or changes while the page is open. Keep it mounted and
 *   change its text when the change must be read.
 * - `'none'`: no `role` attribute; text that never changes, or an Alert inside another live region.
 */
export type AlertRole = MachineAlertRole;

/**
 * A static message box in the page: an optional icon, a title, a description and optional actions, all written by
 * you. It renders a `<div>` with `role="alert"` by default. Nothing pops up, nothing closes by itself and the box
 * never takes focus. Native attributes fall through to the root.
 *
 * The default role makes screen readers read the box at once each time it is inserted or its text changes. Use
 * `role="status"` for a message that can wait, and `role="none"` for text that never changes. Colour alone says
 * nothing: write the meaning, such as "Error" or "Saved", in the title or the text.
 *
 * @example
 * <AlertRoot>
 *   <AlertIcon><SvgIcon icon-name="info" /></AlertIcon>
 *   <AlertContent>
 *     <AlertTitle>Saved</AlertTitle>
 *     <AlertDescription>Your changes are stored.</AlertDescription>
 *   </AlertContent>
 * </AlertRoot>
 *
 * @cckPart root
 */
export interface AlertRootProps {
  /**
   * The role of the box. `'none'` renders no `role` attribute. It can change while the Alert is mounted.
   *
   * @cckSemantic alert.role
   * @cckParity Same values in every framework.
   * @defaultValue 'alert'
   */
  readonly role?: AlertRole | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * Holds the icon you write, before the text. It renders a `<span>` and always has `aria-hidden="true"`, so the meaning must be in the text.
 *
 * @example
 * <AlertIcon><SvgIcon icon-name="info" /></AlertIcon>
 *
 * @cckPart icon
 */
export interface AlertIconProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`. Keep a phrasing element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * Wraps the title, the description and, when you write it inside, the actions. It renders a `<div>` and adds no role.
 *
 * @example
 * <AlertContent>
 *   <AlertTitle>Saved</AlertTitle>
 *   <AlertDescription>Your changes are stored.</AlertDescription>
 * </AlertContent>
 *
 * @cckPart content
 */
export interface AlertContentProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The short line that says what happened. It renders a `<div>` and adds no role. To make it a heading, set `as="h3"`; pick the level that fits the page.
 *
 * @example
 * <AlertTitle as="h3">Payment failed</AlertTitle>
 *
 * @cckPart title
 */
export interface AlertTitleProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The longer text. It renders a `<div>` and adds no role, so it may hold a list or links.
 *
 * @example
 * <AlertDescription>Check the card number and try again.</AlertDescription>
 *
 * @cckPart description
 */
export interface AlertDescriptionProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * Holds your buttons or links. It renders a `<div>` and adds no role. Write it inside `AlertContent` to place it under the text, or as a child of `AlertRoot` to place it at the end of the row.
 *
 * @example
 * <AlertActions><Button>Retry</Button></AlertActions>
 *
 * @cckPart actions
 */
export interface AlertActionsProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its class. It is ignored with
   * `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto the one element or component child of its default slot, instead of rendering its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}
