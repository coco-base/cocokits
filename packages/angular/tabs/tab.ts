import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  type OnInit,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import { IdGenerator, bindAttrs } from '@cocokits/angular-core';
import type { TabsItem } from '@cocokits/machines/tabs';
import { CckTabContent } from './tab-content';
import { CckTabLabel } from './tab-label';
import { injectCckTabs } from './tabs';
import type { CckTabRegistration } from './tabs-types';

/**
 * One tab. The element is the panel, and the `cck-tabs` around it makes the trigger in its list. The content you write inside it is the content of the panel.
 *
 * Give the trigger its text with `label`, or its markup with a `cckTabLabel` template. The panel is hidden while its tab is not selected. It holds its content only while the tab is selected. With `preserveContent` on the tabs it holds the content from the start.
 *
 * A tab is found by its position. Its optional `value` is only reported in the change events. The `id` input is the id of the trigger.
 *
 * @example
 * <cck-tabs aria-label="Account settings">
 *   <cck-tab label="Account">Change your name.</cck-tab>
 * </cck-tabs>
 * @cckPart panel
 * @cckSection trigger label label
 * @cckSlot default - The content of the panel. When not set, the panel is empty.
 * @cckSlot label ng-template[cckTabLabel] - Your own markup for the trigger. When not set, the trigger shows the `label` text.
 * @cckSlot content ng-template[cckTabContent] - The content of the panel, made when the tab is selected. When not set, the panel shows the content you write inside the tab.
 */
@Component({
  selector: 'cck-tab',
  exportAs: 'cckTab',
  encapsulation: ViewEncapsulation.None,
  imports: [NgTemplateOutlet],
  host: {
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-label]': 'null',
    '[attr.tabindex]': 'props().tabIndex',
    '[hidden]': 'props().hidden === true',
    '[attr.data-orientation]': 'props()["data-orientation"]',
    '[attr.data-selected]': 'props()["data-selected"] ?? null',
    '[attr.label]': 'null',
    '[attr.value]': 'null',
    '[attr.disabled]': 'null',
  },
  template: `
    @if (hasContent()) {
      @if (contentTemplate(); as template) {
        <ng-container [ngTemplateOutlet]="template" />
      }
      <ng-content />
    }
  `,
})
export class CckTab implements CckTabRegistration, OnInit {
  /**
   * Whether the user cannot select the tab. The arrow keys skip its trigger.
   * @defaultValue false
   * @cckSemantic tabs.trigger.disabled
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The text of the trigger. When not set, the trigger shows the `cckTabLabel` template, or no text.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly label = input<string | undefined>(undefined);

  /**
   * The value of the tab, such as `'account'`. `selectedTabChange` and `focusChange` send it as `value`.
   * @remarks It does not select the tab: use `selectedIndex`. When not set, the events send `undefined`. When you load your list again and every tab is made again, the selected tab is found by its value, or by its `label`, and stays selected.
   * @cckSemantic tabs.trigger.value
   * @cckParity The tab is still selected by its position.
   */
  readonly value = input<string | undefined>(undefined);

  /**
   * The `id` of the trigger. The panel points at it with `aria-labelledby`. When not set, the trigger gets a generated id.
   * @cckSemantic none
   * @cckParity Declared as an input; the Tabs sets it on the trigger it renders.
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The accessible name of the trigger. The trigger gets it, and the panel does not keep it. When not set, the text of the trigger names it.
   * @cckSemantic none
   * @cckParity Declared as an input; the Tabs sets it on the trigger it renders.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The `id` of the element that names the trigger. The trigger gets it, and the panel does not keep it. When not set, the text of the trigger names it.
   * @cckSemantic none
   * @cckParity Declared as an input; the Tabs sets it on the trigger it renders.
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /** The markup of the trigger, when the author wrote a `cckTabLabel` template. @internal */
  readonly _labelTemplate: Signal<TemplateRef<unknown> | undefined> = computed(() => this.labelSlot()?._template);

  /** The section element, which is the panel. @internal */
  readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The machine's view of this tab: its position as the value, its generated key and its trigger id. @internal */
  readonly _item: Signal<TabsItem>;

  /** Whether this tab is the selected one. @internal */
  readonly _selected: Signal<boolean>;

  private readonly root = injectCckTabs('cck-tab');
  private readonly destroyRef = inject(DestroyRef);
  private readonly key = inject(IdGenerator).getId('cck-tab');
  private readonly labelSlot = contentChild(CckTabLabel, { descendants: false });
  private readonly contentSlot = contentChild(CckTabContent, { descendants: false });
  protected readonly contentTemplate = computed(() => this.contentSlot()?._template);
  private readonly shown: Signal<boolean>;
  protected readonly props = computed(() => this.root._parts().panel(this._item()));
  protected readonly hasContent = computed(() =>
    // A `cckTabContent` template is made on the first visit; content written directly exists from the start.
    this.root
      ._parts()
      .hasContent(this._item(), this.root.preserveContent() && (this.shown() || !this.contentTemplate())),
  );

  constructor() {
    this._item = computed(() => ({
      value: this.root._indexOf(this),
      key: this.key,
      id: this.id(),
      disabled: this.disabled(),
    }));
    this._selected = computed(() => this.root._selectedTab() === this);
    // Once the tab was shown it stays "shown", which `preserveContent` uses to keep a template.
    this.shown = linkedSignal<boolean, boolean>({
      source: this._selected,
      computation: (selected, previous) => selected || (previous?.value ?? false),
    });
    bindAttrs(this._element, () => this.root._theme().panel);
  }

  /** Registers with the Tabs once the inputs are set: the root reads `disabled` and `id` of every tab. @internal */
  ngOnInit(): void {
    this.destroyRef.onDestroy(this.root._register(this));
  }
}
