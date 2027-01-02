import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  type OnInit,
  type Signal,
} from '@angular/core';
import { CckAttrs, IdGenerator, bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { focusedElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { createPresence } from '@cocokits/cdk/presence';
import { writeContentSize } from '@cocokits/cdk/content-size';
import {
  accordionAnatomy,
  accordionContentSizeVariables,
  getAccordionItemProps,
  type AccordionItemParts,
} from '@cocokits/machines/accordion';
import { containsDeep } from '@cocokits/utils';
import { injectCckAccordion, type CckAccordionItemRegistration } from './accordion';
import { CckAccordionLabel } from './accordion-label';

/**
 * The level of the heading that holds the button of an item.
 * @cckValue 1 - An `h1` heading.
 * @cckValue 2 - An `h2` heading.
 * @cckValue 3 - An `h3` heading.
 * @cckValue 4 - An `h4` heading.
 * @cckValue 5 - An `h5` heading.
 * @cckValue 6 - An `h6` heading.
 */
export type AccordionHeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * One section of an accordion. It makes a heading with a button, called the trigger, and the content. The content you write inside it is the content of the section.
 *
 * Give the trigger its text with `label`, or its markup with a `cckAccordionLabel` template. The content element of a closed item stays in the page, empty and `hidden`.
 *
 * The indicator draws the icon your theme names in `components.accordion.icons.indicator`, else the default `chevron-down`. Register a theme icon with `provideCckIcons`.
 *
 * @example
 * <cck-accordion-item label="Shipping" [(expanded)]="open">Orders leave in two days.</cck-accordion-item>
 * @cckPart item
 * @cckPart header
 * @cckPart content
 * @cckSection trigger label label
 * @cckSlot default - The content of the section. When not set, the section is empty.
 * @cckSlot label ng-template[cckAccordionLabel] - Your own markup for the trigger. When not set, the trigger shows the `label` text.
 */
@Component({
  selector: 'cck-accordion-item',
  exportAs: 'cckAccordionItem',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckSvgIcon, NgTemplateOutlet],
  host: {
    '[class]': 'parts().item.class',
    '[attr.data-state]': 'parts().item["data-state"]',
    '[attr.data-disabled]': 'parts().item["data-disabled"] ?? null',
    '[attr.data-orientation]': 'parts().item["data-orientation"]',
    '[attr.label]': 'null',
    '[attr.expanded]': 'null',
    '[attr.disabled]': 'null',
    '[attr.headinglevel]': 'null',
    '[attr.value]': 'null',
  },
  template: `
    <ng-template #triggerTemplate>
      <button
        #trigger
        [class]="parts().trigger.class"
        [attr.id]="parts().trigger.id"
        [attr.type]="parts().trigger.type"
        [attr.aria-expanded]="parts().trigger['aria-expanded']"
        [attr.aria-controls]="parts().trigger['aria-controls'] ?? null"
        [attr.aria-disabled]="parts().trigger['aria-disabled'] ?? null"
        [attr.disabled]="parts().trigger.disabled ? '' : null"
        [attr.data-state]="parts().trigger['data-state']"
        [attr.data-orientation]="parts().trigger['data-orientation']"
        [attr.data-disabled]="parts().trigger['data-disabled'] ?? null"
        [attr.data-focus-visible]="parts().trigger['data-focus-visible'] ?? null"
        [cckAttrs]="root._theme().trigger"
        (click)="parts().trigger.onClick($event)"
        (keydown)="parts().trigger.onKeyDown($event)"
        (focus)="root._onTriggerFocus(_key())"
        (blur)="root._focusVisibleKey.set(undefined)"
      >
        @if (labelSlot(); as slot) {
          <ng-container [ngTemplateOutlet]="slot._template" />
        } @else {
          {{ label() }}
        }
        <span
          [class]="parts().indicator.class"
          [attr.aria-hidden]="parts().indicator['aria-hidden']"
          [cckAttrs]="root._theme().indicator"
        >
          <cck-svg-icon [iconName]="indicatorIconName()" />
        </span>
      </button>
    </ng-template>
    @switch (headingLevel()) {
      @case (1) {
        <h1
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h1>
      }
      @case (2) {
        <h2
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h2>
      }
      @case (4) {
        <h4
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h4>
      }
      @case (5) {
        <h5
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h5>
      }
      @case (6) {
        <h6
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h6>
      }
      @default {
        <h3
          [class]="parts().header.class"
          [attr.data-state]="parts().header['data-state']"
          [attr.data-disabled]="parts().header['data-disabled'] ?? null"
          [attr.data-orientation]="parts().header['data-orientation']"
          [cckAttrs]="root._theme().header"
        >
          <ng-container [ngTemplateOutlet]="triggerTemplate" />
        </h3>
      }
    }
    <div
      #content
      [class]="parts().content.class"
      [attr.id]="parts().content.id"
      [attr.role]="parts().content.role"
      [attr.aria-labelledby]="parts().content['aria-labelledby']"
      [hidden]="parts().content.hidden === true"
      [attr.data-state]="parts().content['data-state']"
      [attr.data-disabled]="parts().content['data-disabled'] ?? null"
      [attr.data-orientation]="parts().content['data-orientation']"
      [cckAttrs]="root._theme().content"
    >
      @if (shown()) {
        <ng-content />
      }
    </div>
  `,
})
export class CckAccordionItem implements CckAccordionItemRegistration, OnInit {
  /**
   * Whether the item is open. Use `[(expanded)]` to read and change it.
   * @remarks The `[(value)]` of the accordion and the `expanded` of each item stay in step: when you change one, the other follows. `expandedChange` emits on every change that does not come from your own `[expanded]`: a click, a key, a method, another item that opens, and a new `value` of the accordion.
   * @defaultValue false
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  readonly expanded = model(false);

  /**
   * Whether the user cannot open or close the item. The arrow keys, `openAll` and `closeAll` skip it.
   * @remarks The accordion `disabled` disables every item. A change of `[expanded]` from the parent still opens or closes it.
   * @defaultValue false
   * @cckSemantic accordion.item.disabled
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The key of the item in the `value` of the accordion. When not set, the item has a generated one that you cannot write from the accordion.
   * @cckSemantic accordion.item.value
   * @cckParity Not available in every framework.
   */
  readonly value = input<string | undefined>(undefined);

  /**
   * The text of the trigger. When not set, the trigger shows the `cckAccordionLabel` template, or no text.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly label = input<string | undefined>(undefined);

  /**
   * The level of the heading that holds the trigger. Choose the level that fits the outline of your page.
   * @defaultValue 3
   * @cckSemantic accordion.header.headingLevel
   */
  readonly headingLevel = input<AccordionHeadingLevel, AccordionHeadingLevel | `${AccordionHeadingLevel}`>(3, {
    transform: (level) => Number(level) as AccordionHeadingLevel,
  });

  /**
   * Emits when the item opens by a click, a key or a method. It never emits when the parent changes `expanded` or the `value` of the accordion.
   * @remarks The accordion reports the open items with `(valueChange)`; these two tell which item changed.
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  readonly opened = output();

  /**
   * Emits when the item closes by a click, a key or a method, or because another item opened. It never emits when the parent changes the `expanded` of this item or the `value` of the accordion.
   * @remarks The accordion reports the open items with `(valueChange)`; these two tell which item changed.
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  readonly closed = output();

  /** The generated id of the item; the ids of the trigger and the content derive from it. @internal */
  readonly _id = inject(IdGenerator).getId(accordionAnatomy.classes.item);

  /** The key of the item in the open value: its `value`, else its generated id. @internal */
  readonly _key = computed(() => this.value() ?? this._id);

  /** @internal */
  readonly _ready = signal(false);

  /** The item element. @internal */
  readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The accordion the item sits in. @internal */
  protected readonly root = injectCckAccordion('cck-accordion-item');

  /** Whether the item is open: in single mode only one item is. */
  protected readonly isOpen = computed(() => this.root._openKeys().includes(this._key()));

  /** Whether the content is still shown: open, or closing while its exit animation runs. */
  private readonly shown = linkedSignal<boolean, boolean>({
    source: this.isOpen,
    computation: (open, previous) => open || (previous?.value ?? false),
  });

  /** The theme's icon when registered, else the default; the part shows it always. */
  protected readonly indicatorIconName = injectPartIconName(accordionAnatomy.block, 'indicator');

  /** The label template, when the author wrote one. @internal */
  protected readonly labelSlot = contentChild(CckAccordionLabel);

  /** The props of the item, header, trigger and content. @internal */
  protected readonly parts: Signal<AccordionItemParts> = computed(() =>
    getAccordionItemProps(
      this.root._state(),
      { id: this._id, key: this._key(), disabled: this.disabled(), contentMounted: true, contentPresent: this.shown() },
      (event) => {
        this.root._send(event);
      },
    ),
  );

  private readonly triggerRef = viewChild<ElementRef<HTMLElement>>('trigger');
  private readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');
  private mounted = false;
  private readonly presence = createPresence({
    getElement: () => this.contentRef()?.nativeElement ?? null,
    onStateChange: (state) => {
      if (state === 'unmounted') this.shown.set(false);
    },
  });

  constructor() {
    bindAttrs(this._element, () => this.root._theme().item);
    const unregister = this.root._register(this);
    inject(DestroyRef).onDestroy(() => {
      unregister();
      this.presence.destroy();
    });

    // After a change of the open state: write the size for the animation (never on the first render), move focus
    // out of closing content, then let the presence wait for the exit.
    afterRenderEffect({
      write: () => {
        const open = this.isOpen();
        untracked(() => {
          this.syncPresence(open);
        });
      },
    });
  }

  /** @internal */
  ngOnInit(): void {
    this._ready.set(true);
  }

  /**
   * Opens the item. It does nothing while the item is disabled.
   * @example
   * <cck-accordion>
   *   <cck-accordion-item label="Shipping" #shipping="cckAccordionItem">Orders leave in two days.</cck-accordion-item>
   * </cck-accordion>
   * <button type="button" (click)="shipping.open()">Show shipping</button>
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  open(): void {
    this.root._send({ type: 'ITEM.OPEN', key: this._key() });
  }

  /**
   * Closes the item. It does nothing while the item is disabled.
   * @example
   * <cck-accordion>
   *   <cck-accordion-item label="Shipping" #shipping="cckAccordionItem">Orders leave in two days.</cck-accordion-item>
   * </cck-accordion>
   * <button type="button" (click)="shipping.close()">Hide shipping</button>
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  close(): void {
    this.root._send({ type: 'ITEM.CLOSE', key: this._key() });
  }

  /**
   * Opens the item when it is closed, and closes it when it is open. It does nothing while the item is disabled.
   * @example
   * <cck-accordion>
   *   <cck-accordion-item label="Shipping" #shipping="cckAccordionItem">Orders leave in two days.</cck-accordion-item>
   * </cck-accordion>
   * <button type="button" (click)="shipping.toggle()">Shipping</button>
   * @cckSemantic none
   * @cckParity The open state lives on each item.
   */
  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  /** @internal */
  _commit(open: boolean): void {
    this.expanded.set(open);
    if (open) this.opened.emit();
    else this.closed.emit();
  }

  /** @internal */
  _write(open: boolean): void {
    this.expanded.set(open);
  }

  /** @internal */
  _focusTrigger(): void {
    moveFocusInFrame(this.triggerRef()?.nativeElement);
  }

  private syncPresence(open: boolean): void {
    const content = this.contentRef()?.nativeElement;
    const measure = this.mounted;
    this.mounted = true;
    if (open) {
      this.presence.setOpen(true);
      if (content && measure) writeContentSize(content, accordionContentSizeVariables);
    } else if (this.presence.state() === 'unmounted') {
      // Opened and closed since the last render: the content was never on screen, so there is no exit to wait for.
      this.shown.set(false);
    } else {
      if (content) {
        writeContentSize(content, accordionContentSizeVariables);
        this.refocus(content);
      }
      this.presence.setOpen(false);
    }
  }

  /** Focus is inside the closing content: it moves to a trigger before the content is hidden. */
  private refocus(content: HTMLElement): void {
    if (!containsDeep(content, focusedElement(content.ownerDocument, [content]))) return;
    const target = this.root._focusTargetOnClose(this._key());
    if (target !== undefined) this.root._focusTrigger(target);
  }
}
