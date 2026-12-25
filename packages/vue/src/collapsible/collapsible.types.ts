import type { Component } from 'vue';
import type { AsTag } from '@cocokits/vue-core';
import type { CollapsibleChangeReason } from '@cocokits/machines/collapsible';

export type { CollapsibleChangeReason };

/**
 * Holds the open state of one block of content and groups its parts. It renders a `<div>` with no role.
 *
 * Bind the state with `v-model:open`. A collapsible inside the content of another is separate: a part belongs to its
 * nearest root.
 *
 * @example
 * <CollapsibleRoot v-model:open="open">
 *   <CollapsibleTrigger>Details<CollapsibleIndicator /></CollapsibleTrigger>
 *   <CollapsibleContent>Orders leave in two days.</CollapsibleContent>
 * </CollapsibleRoot>
 *
 * @cckPart root
 */
export interface CollapsibleRootProps {
  /**
   * Whether the content is open, bound with `v-model:open`. When not set, the collapsible keeps its own state, which
   * starts as `defaultOpen`.
   *
   * If you listen for changes and do not accept one, the old value stays.
   *
   * @cckSemantic collapsible.open
   * @defaultValue false
   * @cckParity Bound with `v-model:open`.
   */
  readonly open?: boolean | undefined;
  /**
   * The modifiers of `v-model:open`. The framework fills it. The component declares it so the modifiers do not
   * reach the DOM.
   *
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly openModifiers?: Record<string, true> | undefined;
  /**
   * Whether the content starts open, for a collapsible whose `v-model:open` is not bound. It is read once, when the
   * collapsible is created. The content is open in the server output.
   *
   * When not set, the content starts closed. A bound `open` ignores it.
   *
   * @cckSemantic none
   * @cckParity The value the component starts with.
   * @defaultValue false
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Whether the triggers are disabled. A click, Enter and Space do nothing. A bound `open` can still change the state.
   *
   * @cckSemantic collapsible.disabled
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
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

/** The events of the CollapsibleRoot. */
export interface CollapsibleRootEmits {
  /**
   * Emits the new open state for `v-model:open` when the user clicks a trigger. A value written by the parent emits
   * nothing.
   *
   * To refuse a change, a parent that bound `v-model:open` keeps its own value. The event carries no reason.
   *
   * @example
   * <CollapsibleRoot :open="open" @update:open="(value) => (open = value)">...</CollapsibleRoot>
   *
   * @cckSemantic collapsible.openChange
   * @cckParity The `update:open` event is the only change event; it carries no reason.
   */
  'update:open': [open: boolean];
}

/**
 * The button that shows and hides the content. It carries `aria-expanded` and `aria-controls`. Its visible text is its
 * accessible name; an icon-only trigger needs `aria-label`.
 *
 * It may sit anywhere inside the root, and a root may hold several. With `as`, a tag or component other than `button`
 * gets the button role, a Tab stop and no `type`. It toggles on Enter and Space. When disabled, it gets
 * `aria-disabled="true"` and `tabindex="-1"` in place of `disabled`.
 *
 * @example
 * <CollapsibleTrigger>Details</CollapsibleTrigger>
 *
 * @cckPart trigger
 */
export interface CollapsibleTriggerProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'button'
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
 * The optional icon that shows the state. Write it inside the trigger. It renders a `<span>` with
 * `aria-hidden="true"`, and shows its own content, else the icon of the theme, else `chevron-down`.
 *
 * @example
 * <CollapsibleTrigger>Details<CollapsibleIndicator /></CollapsibleTrigger>
 *
 * @cckPart indicator
 */
export interface CollapsibleIndicatorProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its state and ARIA. It is
   * ignored with `asChild`.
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
 * The block that is shown and hidden. It renders a `<div>` with no role and a generated `id`. While closed it carries
 * the native `hidden` attribute and, unless `forceMount` is set, no children.
 *
 * After each change it gets the inline `--collapsible-content-height` and `--collapsible-content-width`, for the
 * open and close animation.
 *
 * @example
 * <CollapsibleContent>Orders leave in two days.</CollapsibleContent>
 *
 * @cckPart content
 */
export interface CollapsibleContentProps {
  /**
   * Whether the children stay rendered while the content is closed. The content is `hidden` then. Use it to keep a
   * form control or the state of a component in the DOM.
   *
   * @cckSemantic collapsible.content.forceMount
   * @defaultValue false
   */
  readonly forceMount?: boolean | undefined;
  /**
   * The tag or component to render in place of the element of the part. The part keeps its state, ids and handlers.
   * It is ignored with `asChild`.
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
