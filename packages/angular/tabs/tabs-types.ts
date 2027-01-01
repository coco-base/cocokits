import type { Signal, TemplateRef } from '@angular/core';
import type { TabsItem } from '@cocokits/machines/tabs';

/** What a Tabs knows about one `cck-tab`: the tab a change event reports. */
export interface CckTabRegistration {
  /** The section element, which is the panel. */
  readonly _element: HTMLElement;
  /** Whether the trigger is disabled. */
  readonly disabled: Signal<boolean>;
  /** The text of the trigger. */
  readonly label: Signal<string | undefined>;
  /** The markup of the trigger, when the author gave a `cckTabLabel` template. */
  readonly _labelTemplate: Signal<TemplateRef<unknown> | undefined>;
  /** The trigger id the author gave, if any. */
  readonly id: Signal<string | undefined>;
  /** The value the author gave the tab, if any. */
  readonly value: Signal<string | undefined>;
  /** The accessible name of the trigger. */
  readonly ariaLabel: Signal<string | undefined>;
  /** The id of the element that names the trigger. */
  readonly ariaLabelledBy: Signal<string | undefined>;
  /** The machine's view of the tab: its position as the value, its generated key and its trigger id. */
  readonly _item: Signal<TabsItem>;
}

/** What `selectedTabChange` and `focusChange` send: the position of the tab, its value and the tab. */
export interface CckTabChangeEvent {
  /** The position of the tab among the tabs, in document order, starting at 0. */
  readonly index: number;
  /** The `value` of the tab, or `undefined` when the tab has none. */
  readonly value: string | undefined;
  /** The tab, with its `label`, its `disabled` state and the `id` of its trigger. */
  readonly tab: CckTabRegistration;
}
