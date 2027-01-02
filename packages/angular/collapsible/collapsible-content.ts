import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
  untracked,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { bindAttrs, sortByDomOrderOf } from '@cocokits/angular-core';
import { writeContentSize } from '@cocokits/cdk/content-size';
import { focusedElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { createPresence } from '@cocokits/cdk/presence';
import {
  collapsibleContentSizeVariables,
  getCollapsibleProps,
  transitionCollapsible,
} from '@cocokits/machines/collapsible';
import { containsDeep } from '@cocokits/utils';
import { injectCckCollapsible } from './collapsible';

/**
 * The block that is shown and hidden. The element stays in the page, `hidden` while closed, and the content you write inside it is removed from the page.
 *
 * @remarks It writes `--collapsible-content-height` and `--collapsible-content-width` after each change of the state, for the open and close animation. Your content is created once and kept, so its state survives a close and an open.
 *
 * @example
 * <cck-collapsible-content>The details.</cck-collapsible-content>
 * @cckPart content
 * @cckSlot default - The block. When not set, the content is empty.
 */
@Component({
  selector: 'cck-collapsible-content',
  exportAs: 'cckCollapsibleContent',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'props().class',
    '[attr.id]': 'props().id',
    '[hidden]': 'props().hidden === true',
    '[attr.data-state]': 'props()["data-state"]',
    '[attr.data-disabled]': 'props()["data-disabled"] ?? null',
    '[attr.forcemount]': 'null',
  },
  template: `
    @if (shown() || forceMount()) {
      <ng-content />
    }
  `,
})
export class CckCollapsibleContent {
  /**
   * Whether the content you write stays in the page while the collapsible is closed. Without it, the content is removed while closed, and the controls in it are not part of a form.
   * @defaultValue false
   * @cckSemantic collapsible.content.forceMount
   */
  readonly forceMount = input(false, { transform: booleanAttribute });

  private readonly root = injectCckCollapsible('cck-collapsible-content');
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly doc = inject(DOCUMENT);

  /** Whether the content is still shown: open, or closing while its exit animation runs. */
  protected readonly shown = linkedSignal<boolean, boolean>({
    source: this.root.open,
    computation: (open, previous) => open || (previous?.value ?? false),
  });

  protected readonly props = computed(
    () => getCollapsibleProps({ ...this.root._state(), contentPresent: this.shown() }, () => undefined).content,
  );

  private mounted = false;
  private readonly presence = createPresence({
    getElement: () => this.element,
    onStateChange: (state) => {
      if (state === 'unmounted') this.shown.set(false);
    },
  });

  constructor() {
    bindAttrs(this.element, () => this.root._theme().content);
    inject(DestroyRef).onDestroy(() => {
      this.presence.destroy();
    });

    // After a change of the open state: write the size for the animation (never on the first render), move focus
    // out of closing content, then let the presence wait for the exit.
    afterRenderEffect({
      write: () => {
        const open = this.root.open();
        untracked(() => {
          this.syncPresence(open);
        });
      },
    });
  }

  private syncPresence(open: boolean): void {
    const measure = this.mounted;
    this.mounted = true;
    if (open) {
      this.presence.setOpen(true);
      if (measure) writeContentSize(this.element, collapsibleContentSizeVariables);
    } else if (this.presence.state() === 'unmounted') {
      // Opened and closed since the last render: the content was never on screen, so there is no exit to wait for.
      this.shown.set(false);
    } else {
      writeContentSize(this.element, collapsibleContentSizeVariables);
      this.refocus();
      this.presence.setOpen(false);
    }
  }

  /** Focus is inside the closing content: the machine says whether it moves to the first trigger outside. */
  private refocus(): void {
    if (!containsDeep(this.element, focusedElement(this.doc, [this.element]))) return;
    const target = sortByDomOrderOf(
      [...this.root._triggers].filter((trigger) => !this.element.contains(trigger)),
      (trigger) => trigger,
    ).at(0);
    const { effects } = transitionCollapsible(
      {
        ...this.root._state(),
        open: true,
        focusInContent: true,
        enabledTriggerOutside: target !== undefined && !target.disabled,
      },
      { type: 'OPEN.SET', open: false },
    );
    if (effects.includes('focusTrigger')) moveFocusInFrame(target);
  }
}
