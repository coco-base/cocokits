import {
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  output,
  type Signal,
} from '@angular/core';
import { IdGenerator, bindAttrs, themeAttrs } from '@cocokits/angular-core';
import {
  collapsibleAnatomy,
  getCollapsibleProps,
  transitionCollapsible,
  type CollapsibleEvent,
  type CollapsibleParts,
  type CollapsibleState,
} from '@cocokits/machines/collapsible';

/**
 * One button that shows and hides one block of content. Put a `button[cckCollapsibleTrigger]` and a `cck-collapsible-content` inside it.
 *
 * Use `[(open)]` to read and change the state. A click on the trigger changes it and emits `openChange`, `opened` or `closed`. A change from the parent emits none of the three.
 *
 * Every part belongs to its nearest `cck-collapsible`. A root can hold several triggers.
 *
 * @example
 * <cck-collapsible [(open)]="open">
 *   <button cckCollapsibleTrigger>Details<cck-collapsible-indicator /></button>
 *   <cck-collapsible-content>The details.</cck-collapsible-content>
 * </cck-collapsible>
 * @cckPart root
 * @cckSlot default - The trigger and the content. When not set, the root is empty.
 */
@Directive({
  selector: 'cck-collapsible',
  exportAs: 'cckCollapsible',
  host: {
    '[class]': '_parts().root.class',
    '[attr.data-state]': '_parts().root["data-state"]',
    '[attr.data-disabled]': '_parts().root["data-disabled"] ?? null',
    '[attr.open]': 'null',
    '[attr.disabled]': 'null',
  },
})
export class CckCollapsible {
  /**
   * Whether the content is shown. Use `[(open)]` to read and change it.
   * @remarks A click on the trigger emits `openChange`. A change from the parent emits nothing. `c.open.set(...)` on the exported instance emits `openChange` but not `opened` or `closed`.
   * @defaultValue false
   * @cckSemantic collapsible.open
   */
  readonly open = model(false);

  /**
   * Whether the user cannot open or close it. The trigger is disabled. A change of `[open]` from the parent still works.
   * @defaultValue false
   * @cckSemantic collapsible.disabled
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * Emits when a click on the trigger opens the content. It never emits when the parent changes `open`.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly opened = output();

  /**
   * Emits when a click on the trigger closes the content. It never emits when the parent changes `open`.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly closed = output();

  /** The generated id; the id of the content derives from it. @internal */
  readonly _id = inject(IdGenerator).getId(collapsibleAnatomy.classes.root);

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(collapsibleAnatomy);

  /** The machine state of the collapsible. @internal */
  readonly _state: Signal<CollapsibleState> = computed(() => ({
    id: this._id,
    open: this.open(),
    disabled: this.disabled(),
  }));

  /** The triggers that are in the DOM. @internal */
  readonly _triggers = new Set<HTMLButtonElement>();

  /** The props of the root, trigger and indicator. The content computes its own, it knows when it is present. @internal */
  readonly _parts: Signal<CollapsibleParts> = computed(() =>
    getCollapsibleProps(this._state(), (event) => {
      this._send(event);
    }),
  );

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this._theme().root);
  }

  /**
   * Runs an event through the machine and applies the result: the new state and the outputs.
   *
   * @param event - The event a trigger sent.
   * @internal
   */
  _send(event: CollapsibleEvent): void {
    const result = transitionCollapsible(this._state(), event);
    if (result.open === this.open()) return;
    this.open.set(result.open);
    if (!result.effects.includes('notify')) return;
    if (result.open) this.opened.emit();
    else this.closed.emit();
  }
}

/**
 * Finds the collapsible a part sits in.
 *
 * @param part - The calling part, for the error message.
 * @returns The collapsible.
 * @internal
 */
export function injectCckCollapsible(part: string): CckCollapsible {
  const root = inject(CckCollapsible, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-collapsible>.`);
  return root;
}
