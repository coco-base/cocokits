import type { ChangeDetails } from '@cocokits/shared';

/**
 * Why the open state changed.
 *
 * @cckValue trigger - The user clicked a trigger.
 */
export type CollapsibleChangeReason = 'trigger';

/** What a change callback receives besides the new value. */
export type CollapsibleChangeDetails = ChangeDetails<CollapsibleChangeReason>;

/** Inputs of `getCollapsibleProps` and `transitionCollapsible`. */
export interface CollapsibleState {
  /** The SSR-stable id of the root, from the adapter's id generator. The content id derives from it. */
  readonly id: string;
  /** Whether the content is open. */
  readonly open: boolean;
  /** Disables the trigger. The parent can still change the state by binding. @defaultValue false */
  readonly disabled?: boolean | undefined;
  /** Whether the trigger is a native `button`. @defaultValue true */
  readonly nativeButton?: boolean | undefined;
  /** Whether the content is still shown: open, or closing while its exit animation runs. @defaultValue `open` */
  readonly contentPresent?: boolean | undefined;
  /**
   * Whether the focus is inside the content (shadow roots included). The adapter reads it with `containsDeep` when it
   * sends an event, never while it renders.
   */
  readonly focusInContent?: boolean | undefined;
  /**
   * Whether a trigger that is outside the content and enabled exists. The adapter reads it when it sends an event.
   */
  readonly triggerEnabled?: boolean | undefined;
}

/** The events the adapters send. */
export type CollapsibleEvent =
  | {
      /** A click (or Enter and Space on a non-native trigger) on a trigger. */
      readonly type: 'TRIGGER.CLICK';
      readonly event: Event;
    }
  | {
      /** The parent wrote the open state (a bound value). It changes no callback; it only checks focus. */
      readonly type: 'OPEN.SET';
      readonly open: boolean;
    };

/**
 * What the adapter does after an event.
 *
 * @cckValue notify - Call the change callback with the new value and reason `'trigger'`.
 * @cckValue focusTrigger - Focus the trigger before the content is hidden.
 */
export type CollapsibleEffect = 'notify' | 'focusTrigger';

/** The result of `transitionCollapsible`. */
export interface CollapsibleTransition {
  /** The state after the event; equal to the current one when nothing changes. */
  readonly open: boolean;
  /** The effects to run, in order; empty when there is nothing to do. */
  readonly effects: readonly CollapsibleEffect[];
}

/** The names of the two custom properties the content gets after each change. */
export interface CollapsibleContentSizeVariables {
  /** The measured height of the content. */
  readonly height: '--collapsible-content-height';
  /** The measured width of the content. */
  readonly width: '--collapsible-content-width';
}

/** Props shared by every part. */
export interface CollapsiblePartProps {
  /** The part's class from the anatomy. */
  readonly class: string;
  /** `'open'` or `'closed'`. */
  readonly 'data-state': 'open' | 'closed';
}

/** Props of the root part. */
export interface CollapsibleRootProps extends CollapsiblePartProps {
  /** Present when the collapsible is disabled. */
  readonly 'data-disabled'?: '' | undefined;
}

/** Props of the trigger. */
export interface CollapsibleTriggerProps extends CollapsibleRootProps {
  /** `'button'` on a native trigger, so it never submits a form; absent otherwise. */
  readonly type?: 'button' | undefined;
  /** `'button'` on a trigger that is not a native button. */
  readonly role?: 'button' | undefined;
  /** `0` on a trigger that is not a native button. */
  readonly tabindex?: 0 | undefined;
  /** `'true'` while the content is open. */
  readonly 'aria-expanded': 'true' | 'false';
  /** The id of the content; the element is always in the DOM. */
  readonly 'aria-controls': string;
  /** `'true'` on a disabled trigger that is not a native button. */
  readonly 'aria-disabled'?: 'true' | undefined;
  /** Native `disabled`, present only on a disabled native trigger. */
  readonly disabled?: true | undefined;
  /** Sends `TRIGGER.CLICK`; the transition ignores a click the author's handler prevented. */
  readonly onClick: (event: Event) => void;
  /** Sends `TRIGGER.CLICK` for Enter and Space on a non-native trigger; absent on a native one. */
  readonly onKeyDown?: ((event: KeyboardEvent) => void) | undefined;
}

/** Props of the indicator: decorative. */
export interface CollapsibleIndicatorProps extends CollapsiblePartProps {
  /** Always `'true'`. */
  readonly 'aria-hidden': 'true';
}

/** Props of the content. */
export interface CollapsibleContentProps extends CollapsibleRootProps {
  /** The content id, `<rootId>-content`. */
  readonly id: string;
  /** Native `hidden`, present while the content is not shown. */
  readonly hidden?: true | undefined;
}

/** What `getCollapsibleProps` returns. */
export interface CollapsibleParts {
  /** The root props. */
  readonly root: CollapsibleRootProps;
  /** The trigger props. */
  readonly trigger: CollapsibleTriggerProps;
  /** The indicator props. */
  readonly indicator: CollapsibleIndicatorProps;
  /** The content props. */
  readonly content: CollapsibleContentProps;
}
