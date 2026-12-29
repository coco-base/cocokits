import {
  DestroyRef,
  Directive,
  ElementRef,
  Renderer2,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
} from '@angular/core';
import { bindAttrs, mergeIds } from '@cocokits/angular-core';
import { hasAccessibleName } from '@cocokits/utils';
import { injectCckDialogRoot } from './dialog-root';

/**
 * The window of the dialog, on a native `<dialog>` that opens with `showModal()`. It shows in the overlay container, not next to the trigger. Its `::backdrop` is the backdrop.
 *
 * Name it with a `cckDialogTitle`, `aria-label` or `aria-labelledby`.
 *
 * @example
 * <button type="button" [cckDialogTriggerFor]="deleteProject">Delete project</button>
 * <ng-template #deleteProject>
 *   <dialog cckDialogContent>
 *     <h2 cckDialogTitle>Delete project</h2>
 *     <button cckDialogClose type="button">Cancel</button>
 *   </dialog>
 * </ng-template>
 * @cckPart content
 * @cckTemplate input trigger cckDialogTriggerFor
 * @cckSlot default - The title, the description, the body and the close buttons. When not set, the dialog is empty.
 */
@Directive({
  selector: 'dialog[cckDialogContent]',
  exportAs: 'cckDialogContent',
  host: {
    '[class]': 'props().class',
    '[style]': 'props().style',
    '[attr.role]': 'props().role ?? null',
    '[id]': 'attrs()?.id ?? props().id',
    '[attr.aria-labelledby]': 'labelledBy()',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.data-state]': 'props()["data-state"]',
    '(close)': 'props().onClose($event)',
  },
})
export class CckDialogContent {
  /**
   * The ids of the elements that name the dialog, as `aria-labelledby`. When not set, the `cckDialogTitle` names it.
   * Bind it as `[aria-labelledby]`, not `[attr.aria-labelledby]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The ids of the elements that describe the dialog, as `aria-describedby`. When not set, the `cck-dialog-description` describes it.
   * Bind it as `[aria-describedby]`, not `[attr.aria-describedby]`.
   * @cckSemantic none
   * @cckParity The native attribute.
   */
  readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  private readonly root = injectCckDialogRoot('Content');
  protected readonly props = computed(() => this.root._parts().content);
  /** What the dialog service adds; `null` for a declarative Dialog, whose own attributes stay as written. */
  protected readonly attrs = this.root._serviceAttrs;
  /**
   * The author's ids, else the Title's. With the service: the ids of its `ariaLabelledBy`, then the Title's; none when
   * `ariaLabel` names the dialog.
   */
  protected readonly labelledBy = computed(() => {
    const attrs = this.attrs();
    const own = this.ariaLabelledBy();
    if (own) return own;
    if (!attrs) return this.props()['aria-labelledby'] ?? null;
    return attrs.label ? null : mergeIds(attrs.labelledBy, this.props()['aria-labelledby']);
  });
  /** The author's ids, else the Description's. With the service: the ids of its `ariaDescribedBy`, then the Description's. */
  protected readonly describedBy = computed(() => {
    const attrs = this.attrs();
    const own = this.ariaDescribedBy();
    if (own) return own;
    if (!attrs) return this.props()['aria-describedby'] ?? null;
    return mergeIds(attrs.describedBy, this.props()['aria-describedby']);
  });

  constructor() {
    const element = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
    this.root._content.set(element);
    inject(DestroyRef).onDestroy(() => {
      this.root._content.update((current) => (current === element ? null : current));
    });
    bindAttrs(element, () => this.root._theme().content);
    // The service owns these attributes of its `<dialog>`; a declarative one keeps what the author wrote.
    const renderer = inject(Renderer2);
    effect(() => {
      const attrs = this.attrs();
      const values: Record<string, string | null> = {
        // The native focusing steps focus the `<dialog>` itself.
        autofocus: this.root._autoFocusDialog() ? '' : null,
      };
      if (attrs) {
        values['aria-label'] = attrs.label ?? null;
        values['aria-modal'] = attrs.ariaModal ? 'true' : null;
      }
      for (const [name, value] of Object.entries(values)) {
        if (value === null) renderer.removeAttribute(element, name);
        else renderer.setAttribute(element, name, value);
      }
    });
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (!hasAccessibleName(element)) {
        console.warn(
          'CocoKits: a DialogContent has no accessible name. Add a cckDialogTitle with text, or an aria-label, or an aria-labelledby that points to an element with text.',
        );
      }
    });
  }
}
