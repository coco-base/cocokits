import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { CollapsibleChangeDetails, CollapsibleChangeReason } from '@cocokits/machines/collapsible';
import type { RenderProp } from '../internal/render-element';

export type { CollapsibleChangeDetails, CollapsibleChangeReason };

/** The state of the Root that the function form of `render` receives. */
export interface CollapsibleState {
  /** Whether the content is open. */
  readonly open: boolean;
  /** Whether the collapsible is disabled. */
  readonly disabled: boolean;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` included, to one element.
 */
export interface CollapsibleRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute, such as `data-state` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part, the `ref` of the rendered element and the `ref` of the part itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** Props of the {@link CollapsibleRoot}. Native `div` props pass through. */
export interface CollapsibleRootProps extends Omit<ComponentPropsWithRef<'div'>, 'color' | 'defaultValue'> {
  /**
   * The trigger and the content: a `Collapsible.Trigger` and a `Collapsible.Content`. When not set, the collapsible
   * is empty.
   *
   * @example
   * <Collapsible.Root>
   *   <Collapsible.Trigger>Details</Collapsible.Trigger>
   *   <Collapsible.Content>More text.</Collapsible.Content>
   * </Collapsible.Root>
   * @cckSemantic collapsible.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the content is open. Setting it makes the collapsible controlled. If you do not update it after
   * `onOpenChange`, the change still shows.
   *
   * When not set, the collapsible keeps its own state, which starts as `defaultOpen`.
   *
   * @defaultValue false
   * @cckSemantic collapsible.open
   * @cckParity The controlled value.
   */
  readonly open?: boolean | undefined;
  /**
   * The start state of a collapsible that you do not control with `open`. Pass it to render open content on the
   * server.
   *
   * @defaultValue false
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultOpen?: boolean | undefined;
  /**
   * Called after the user opens or closes the content. It receives the new state and a details object with the
   * `reason` (`'trigger'`) and the `event`.
   *
   * It is never called when you change `open` yourself.
   *
   * @example
   * const [open, setOpen] = useState(false);
   * <Collapsible.Root open={open} onOpenChange={setOpen}>...</Collapsible.Root>
   * @cckSemantic collapsible.openChange
   * @cckParity The change callback of this component.
   */
  readonly onOpenChange?: ((open: boolean, details: CollapsibleChangeDetails) => void) | undefined;
  /**
   * Whether the trigger is disabled. The user cannot open or close the content. A controlled `open` can still change
   * it.
   *
   * @defaultValue false
   * @cckSemantic collapsible.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<CollapsibleRenderProps, CollapsibleState> | undefined;
}

/** Props of the {@link CollapsibleTrigger}. Native button props pass through. */
export interface CollapsibleTriggerProps extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'disabled' | 'value'> {
  /**
   * The text of the trigger, which is also its accessible name. When not set, the trigger has no name, so an icon-only
   * trigger needs an `aria-label`. Put a `Collapsible.Indicator` inside it for the open and close icon.
   *
   * @example
   * <Collapsible.Trigger>Details <Collapsible.Indicator /></Collapsible.Trigger>
   * @cckSemantic collapsible.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the rendered element is a native `<button>`. Set it to `false` when `render` gives another element.
   *
   * An enabled non-native element gets `role="button"`, `tabindex="0"` and activation by Enter and Space. It gets no
   * `type`. A disabled one gets `aria-disabled="true"` and `tabindex="-1"` in place of `disabled`.
   *
   * In development, a tag that does not match logs an error.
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
   * When not set, the part renders its own element. An element that is not a `<button>` also needs
   * `nativeButton={false}`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<CollapsibleRenderProps, CollapsibleState> | undefined;
}

/** Props of the {@link CollapsibleIndicator}. Native `span` props pass through. */
export interface CollapsibleIndicatorProps extends Omit<ComponentPropsWithRef<'span'>, 'color'> {
  /**
   * Your own icon. When not set, the part draws the icon the theme names, else `chevron-down`.
   *
   * @example
   * <Collapsible.Indicator><SvgIcon iconName="plus" /></Collapsible.Indicator>
   * @cckSemantic collapsible.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<CollapsibleRenderProps, CollapsibleState> | undefined;
}

/** Props of the {@link CollapsibleContent}. Native `div` props pass through. */
export interface CollapsibleContentProps extends Omit<ComponentPropsWithRef<'div'>, 'color'> {
  /**
   * The block that opens and closes. When not set, the open content is empty.
   *
   * @example
   * <Collapsible.Content>More text.</Collapsible.Content>
   * @cckSemantic collapsible.default
   */
  readonly children?: ReactNode | undefined;
  /**
   * Whether the children of the content stay rendered while it is closed. The element itself is always rendered,
   * with the native `hidden` attribute while closed and no children unless this is set. Kept children are hidden,
   * so a form control inside still takes part in the form.
   *
   * @defaultValue false
   * @cckSemantic collapsible.content.forceMount
   */
  readonly forceMount?: boolean | undefined;
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props and the state
   * of the part. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<CollapsibleRenderProps, CollapsibleState> | undefined;
}

/** A Collapsible part: a function component with its `displayName`. */
export interface CollapsiblePart<P> {
  (props: P): ReactElement | null;
  displayName: string;
}
