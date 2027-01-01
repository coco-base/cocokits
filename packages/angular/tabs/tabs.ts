import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
  type Signal,
} from '@angular/core';
import {
  CckAttrs,
  CckDirection,
  IdGenerator,
  injectComponentConfig,
  sortByDomOrderOf,
  themeAttrs,
} from '@cocokits/angular-core';
import { scrollItemIntoList, trackActiveIndicator, type ActiveIndicator } from '@cocokits/cdk/active-indicator';
import { trackFocusVisible, type FocusVisibleTracker } from '@cocokits/cdk/focus';
import { createRovingFocus } from '@cocokits/cdk/roving-focus';
import {
  getTabsProps,
  replaceRemovedTab,
  resolveSelectedTab,
  tabsAnatomy,
  transitionTabs,
  type TabsActivationMode,
  type TabsEvent,
  type TabsOrientation,
  type TabsParts,
  type TabsState,
} from '@cocokits/machines/tabs';
import { CCK_TABS_CONFIG } from './tabs-config';
import type { CckTabChangeEvent, CckTabRegistration } from './tabs-types';

/**
 * A row of tabs with one panel for each tab. One tab is selected at a time. You write one `cck-tab` for each tab.
 *
 * The tabs make the list with the buttons, called triggers, and one moving indicator. The list comes before the panels. Name the list with `aria-label` or `aria-labelledby`.
 *
 * The arrow keys, Home and End move the focus between the enabled triggers. A panel holds its content only while its tab is selected, unless `preserveContent` is set.
 *
 * @example
 * <cck-tabs aria-label="Account settings" [(selectedIndex)]="tab">
 *   <cck-tab label="Account">Change your name.</cck-tab>
 *   <cck-tab>
 *     <ng-template cckTabLabel><b>Password</b></ng-template>
 *     <ng-template cckTabContent>Change your password.</ng-template>
 *   </cck-tab>
 * </cck-tabs>
 * @cckPart root
 * @cckPart list
 * @cckPart indicator
 * @cckSlot default - The `cck-tab` elements. When not set, the list and the panels are empty.
 */
@Component({
  selector: 'cck-tabs',
  exportAs: 'cckTabs',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, NgTemplateOutlet],
  host: {
    '[attr.selectedindex]': 'null',
    '[attr.orientation]': 'null',
    '[attr.activationmode]': 'null',
    '[attr.preservecontent]': 'null',
    '[class]': '_parts().root.class',
    '[attr.data-orientation]': '_parts().root["data-orientation"]',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
  template: `
    <div
      #list
      [class]="_parts().list.class"
      [attr.role]="_parts().list.role"
      [attr.aria-orientation]="_parts().list['aria-orientation']"
      [attr.aria-label]="ariaLabel() ?? null"
      [attr.aria-labelledby]="ariaLabelledBy() ?? null"
      [attr.data-orientation]="_parts().list['data-orientation']"
      [cckAttrs]="_theme().list"
      (keydown)="onKeydown($event)"
    >
      @for (tab of ordered(); track tab) {
        @let props = _parts().trigger(tab._item());
        <button
          #trigger
          [class]="props.class"
          [attr.id]="props.id"
          [attr.role]="props.role"
          [attr.type]="props.type"
          [attr.aria-selected]="props['aria-selected']"
          [attr.aria-controls]="props['aria-controls']"
          [attr.aria-label]="tab.ariaLabel() ?? null"
          [attr.aria-labelledby]="tab.ariaLabelledBy() ?? null"
          [attr.tabindex]="props.tabIndex"
          [attr.disabled]="props.disabled ? '' : null"
          [attr.data-orientation]="props['data-orientation']"
          [attr.data-selected]="props['data-selected'] ?? null"
          [attr.data-disabled]="props['data-disabled'] ?? null"
          [attr.data-focus-visible]="props['data-focus-visible'] ?? null"
          [cckAttrs]="_theme().trigger"
          (click)="props.onClick($event)"
          (focus)="onTriggerFocus(tab)"
          (blur)="focusVisibleTab.set(undefined)"
        >
          <span [class]="_parts().triggerLabel.class" [cckAttrs]="_theme().triggerLabel">
            @if (tab._labelTemplate(); as template) {
              <ng-container [ngTemplateOutlet]="template" />
            } @else {
              {{ tab.label() }}
            }
          </span>
        </button>
      }
      <span
        #indicator
        [class]="_parts().indicator.class"
        [attr.aria-hidden]="_parts().indicator['aria-hidden']"
        [cckAttrs]="_theme().indicator"
      ></span>
    </div>
    <ng-content />
  `,
})
export class CckTabs {
  private readonly config = injectComponentConfig('tabs', CCK_TABS_CONFIG, { preserveContent: false });

  /**
   * The position of the selected tab, starting at 0. Use `[(selectedIndex)]` to read and change it. When not set, the first enabled tab is selected, and the value stays `null` until the user selects a tab.
   *
   * `null` is the same as not set.
   * @remarks A position outside the tabs selects the nearest tab. When you add or remove tabs, the position follows the selected tab.
   * @cckSemantic tabs.value
   */
  readonly selectedIndex = model<number | null>(null);

  /**
   * Whether the triggers sit in a row or in a column.
   * @defaultValue 'horizontal'
   */
  readonly orientation = input<TabsOrientation>('horizontal');

  /**
   * When a trigger that gets the focus from an arrow key is selected.
   * @defaultValue 'automatic'
   */
  readonly activationMode = input<TabsActivationMode>('automatic');

  /**
   * Whether every panel keeps its content rendered from the start. The panel is hidden while its tab is not selected. When not set, the Tabs config gives the value.
   * @remarks A `cckTabContent` template is made when its tab is selected for the first time, and is then kept. The config is read once, when the Tabs is created. Without a config the content is removed when the tab is left.
   * @defaultValue false
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly preserveContent = input(this.config().preserveContent, { transform: booleanAttribute });

  /**
   * The accessible name of the list. The list gets it, and the host does not keep it. When not set, name the list with `aria-labelledby`.
   * @cckSemantic tabs.list.aria-label
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The `id` of the element that names the list. The list gets it, and the host does not keep it. When not set, name the list with `aria-label`.
   * @cckSemantic tabs.list.aria-labelledby
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * Emits after the user selects a tab with a click or a key. It sends a `CckTabChangeEvent` with the position and the tab.
   * @remarks It also emits once when you remove the selected tab. The next enabled tab is then selected, or the one before it. It never emits when the parent changes `selectedIndex`.
   * @example
   * <cck-tabs aria-label="Account settings" (selectedTabChange)="onSelect($event)">
   *   <cck-tab label="Account">Change your name.</cck-tab>
   *   <cck-tab label="Password">Change your password.</cck-tab>
   * </cck-tabs>
   * <!-- In the class: onSelect(event: CckTabChangeEvent) { console.log(event.index, event.tab.label()); } -->
   * @cckSemantic tabs.valueChange
   */
  readonly selectedTabChange = output<CckTabChangeEvent>();

  /**
   * Emits when the keyboard moves the focus to a trigger. It sends a `CckTabChangeEvent` with the position and the tab.
   * @remarks An arrow key, Home, End or Tab into the list moves the focus. A click does not emit.
   * @example
   * <cck-tabs aria-label="Account settings" (focusChange)="onFocus($event)">
   *   <cck-tab label="Account">Change your name.</cck-tab>
   *   <cck-tab label="Password">Change your password.</cck-tab>
   * </cck-tabs>
   * <!-- In the class: onFocus(event: CckTabChangeEvent) { console.log(event.index); } -->
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly focusChange = output<CckTabChangeEvent>();

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(tabsAnatomy);

  private readonly registry = signal<ReadonlySet<CckTabRegistration>>(new Set());

  /** The tabs in document order. */
  protected readonly ordered = linkedSignal<ReadonlySet<CckTabRegistration>, readonly CckTabRegistration[]>({
    source: this.registry,
    computation: (tabs) => sortByDomOrderOf([...tabs], (tab) => tab._element),
  });

  /**
   * The selected tab. It follows the position `selectedIndex` names; while that position does not change the
   * tab stays selected when others are added or removed before it, and a removed tab gives way to the next enabled
   * tab, else to the one before.
   * @internal
   */
  readonly _selectedTab = linkedSignal<
    { model: number | null; tabs: readonly CckTabRegistration[]; settled: boolean },
    CckTabRegistration | undefined
  >({
    source: () => ({ model: this.selectedIndex(), tabs: this.ordered(), settled: this.settled() }),
    computation: ({ model, tabs }, previous) => {
      if (tabs.length === 0) return undefined;
      const before = previous?.value;
      // The tabs register one after the other while the first view is built: only a settled tab is kept.
      if (previous?.source.settled && previous.source.model === model && previous.source.tabs.length > 0) {
        // The tab that takes the place of a removed one is chosen after the render, when every tab has its inputs.
        return before && tabs.includes(before) ? before : undefined;
      }
      if (model === null) {
        const first = resolveSelectedTab(
          tabs.map((tab) => tab._item()),
          undefined,
        );
        return typeof first === 'number' ? tabs[first] : undefined;
      }
      return tabs[Math.min(Math.max(model, 0), tabs.length - 1)];
    },
  });

  /** Whether the first view is built, so every tab of the template is registered. */
  private readonly settled = signal(false);

  /** The tab whose trigger has keyboard focus visible. */
  protected readonly focusVisibleTab = signal<CckTabRegistration | undefined>(undefined);

  private readonly id = inject(IdGenerator).getId(tabsAnatomy.classes.root);
  private readonly direction = inject(CckDirection);
  private readonly listRef = viewChild<ElementRef<HTMLElement>>('list');
  private readonly indicatorRef = viewChild<ElementRef<HTMLElement>>('indicator');
  private readonly triggerRefs = viewChildren<ElementRef<HTMLElement>>('trigger');
  private focusTracker: FocusVisibleTracker | undefined;
  private indicator: ActiveIndicator | undefined;
  private selectionRendered = false;

  private readonly state = computed<TabsState>(() => {
    const tabs = this.ordered();
    const selected = this._selectedTab();
    const index = selected ? tabs.indexOf(selected) : -1;
    const focusVisible = this.focusVisibleTab();
    return {
      id: this.id,
      items: tabs.map((tab) => tab._item()),
      value: index >= 0 ? index : undefined,
      orientation: this.orientation(),
      activationMode: this.activationMode(),
      dir: this.direction.dir(),
      focusVisibleValue: focusVisible ? tabs.indexOf(focusVisible) : undefined,
    };
  });

  /** The props of every part and of each tab's trigger and panel. @internal */
  readonly _parts: Signal<TabsParts> = computed(() =>
    getTabsProps(this.state(), (event) => {
      this.send(event);
    }),
  );

  /** The keyboard handler of the list; a new one when the orientation changes. */
  protected readonly roving = computed(() => {
    const orientation = this.orientation();
    return createRovingFocus({
      getItems: () =>
        this.triggerRefs().map((trigger, index) => ({
          element: trigger.nativeElement,
          disabled: this.ordered()[index]?.disabled() ?? true,
        })),
      strategy: 'focus',
      orientation,
      loop: true,
      getDirection: () => this.direction.dir(),
      getCurrentIndex: () => this.selectedIndexOf(),
      onActiveChange: (index, { event }) => {
        this.send({ type: 'TRIGGER.NAVIGATE', value: index, event });
        this.scrollTriggerIntoView(index);
      },
    });
  });

  constructor() {
    // The order of the tabs: a keyed reorder changes no signal the root tracks.
    afterEveryRender({
      read: () => {
        const current = untracked(this.ordered);
        const sorted = sortByDomOrderOf(current, (tab) => tab._element);
        if (sorted.some((tab, index) => tab !== current[index])) this.ordered.set(sorted);
      },
    });

    // The position follows the selected tab when tabs come and go, and a position outside the tabs is clamped. A removed
    // selected tab gives way to another one, which is reported, unless the parent wrote another position by then.
    let last: { readonly tab: CckTabRegistration; readonly tabs: readonly CckTabRegistration[] } | undefined;
    afterRenderEffect({
      read: () => {
        if (!this.settled()) return;
        const tabs = this.ordered();
        const model = this.selectedIndex();
        if (tabs.length === 0) last = undefined;
        const selected = this._selectedTab();
        const tab =
          selected ??
          replaceRemovedTab(last?.tabs ?? [], tabs, last?.tab, (candidate) => candidate?.disabled() === false);
        if (!tab) return;
        const index = tabs.indexOf(tab);
        const isReported = !selected && last !== undefined;
        last = { tab, tabs };
        untracked(() => {
          if (!selected) this._selectedTab.set(tab);
          if (model !== null && index !== model) this.selectedIndex.set(index);
          if (isReported) this.selectedTabChange.emit({ index, value: tab.value(), tab });
        });
      },
    });

    afterNextRender(() => {
      this.settled.set(true);
      const doc = this.listRef()?.nativeElement.ownerDocument;
      if (doc) this.focusTracker = trackFocusVisible(doc);
    });

    // Measures the selected trigger into the indicator after every selection, order, orientation or direction change.
    afterRenderEffect({
      write: () => {
        this._selectedTab();
        this.ordered();
        this.orientation();
        this.direction.dir();
        untracked(() => {
          this.indicator ??= trackActiveIndicator({
            getList: () => this.listRef()?.nativeElement ?? null,
            getActiveItem: () => this.triggerElement(this.selectedIndexOf()) ?? null,
            getIndicator: () => this.indicatorRef()?.nativeElement ?? null,
            getItems: () => this.triggerRefs().map((trigger) => trigger.nativeElement),
          });
          this.indicator.update();
        });
      },
    });

    // Scrolls the list to the selected trigger when the selection changes after the first render.
    afterRenderEffect({
      write: () => {
        const selected = this._selectedTab();
        untracked(() => {
          if (this.selectionRendered && selected) this.scrollTriggerIntoView(this.selectedIndexOf());
          this.selectionRendered = true;
        });
      },
    });

    inject(DestroyRef).onDestroy(() => {
      this.focusTracker?.destroy();
      this.indicator?.destroy();
    });
  }

  /**
   * Registers a tab section.
   *
   * @param tab - The section.
   * @returns The function that unregisters it.
   * @internal
   */
  _register(tab: CckTabRegistration): () => void {
    this.registry.update((tabs) => new Set(tabs).add(tab));
    return () => {
      this.registry.update((tabs) => {
        const next = new Set(tabs);
        next.delete(tab);
        return next;
      });
    };
  }

  /**
   * The position of a tab among the tabs in document order.
   *
   * @param tab - The section.
   * @returns The position, `0` while the tab is not registered.
   * @internal
   */
  _indexOf(tab: CckTabRegistration): number {
    return Math.max(this.ordered().indexOf(tab), 0);
  }

  /**
   * Moves between the triggers with the arrow keys, Home and End. A key with Shift is not a move. The handler
   * returns nothing: a template listener that returns `false` would cancel Tab and Enter.
   *
   * @param event - The key press on the list.
   * @internal
   */
  protected onKeydown(event: KeyboardEvent): void {
    if (!event.shiftKey) this.roving().handleKeyDown(event);
  }

  /**
   * Marks the trigger as keyboard-focused when the last input was the keyboard, and reports it.
   *
   * @param tab - The tab whose trigger received focus.
   * @internal
   */
  protected onTriggerFocus(tab: CckTabRegistration): void {
    if (this.focusTracker?.isFocusVisible() !== true) {
      this.focusVisibleTab.set(undefined);
      return;
    }
    this.focusVisibleTab.set(tab);
    this.focusChange.emit({ index: this.ordered().indexOf(tab), value: tab.value(), tab });
  }

  private selectedIndexOf(): number {
    const selected = this._selectedTab();
    return selected ? this.ordered().indexOf(selected) : -1;
  }

  private triggerElement(index: number): HTMLElement | undefined {
    return this.triggerRefs()[index]?.nativeElement;
  }

  private scrollTriggerIntoView(index: number): void {
    const list = this.listRef()?.nativeElement;
    const trigger = this.triggerElement(index);
    if (list && trigger) scrollItemIntoList(list, trigger);
  }

  private send(event: TabsEvent): void {
    const result = transitionTabs(this.state(), event);
    if (typeof result.select === 'number') {
      const tab = this.ordered().at(result.select);
      this.selectedIndex.set(result.select);
      if (tab) this.selectedTabChange.emit({ index: result.select, value: tab.value(), tab });
    }
    if (typeof result.focus === 'number') this.triggerElement(result.focus)?.focus();
  }
}

/**
 * Finds the Tabs a section sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The Tabs.
 * @internal
 */
export function injectCckTabs(part: string): CckTabs {
  const root = inject(CckTabs, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-tabs>.`);
  return root;
}
