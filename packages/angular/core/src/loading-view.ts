import { computed, Directive, inject, TemplateRef, untracked, type Signal } from '@angular/core';

/**
 * Your own content for the loading view of a component. Put the `ng-template` directly inside the component that loads the data.
 *
 * When not set, the component shows its own loading indicator and text. An empty template shows no loading view.
 *
 * @remarks
 * The content is created one extra time and destroyed, to find out whether the template is empty. So it must have no
 * side effects. A template whose only content is a closed `@if` is not empty.
 *
 * @example
 * <ng-template cckLoadingView>Loading the cities…</ng-template>
 */
@Directive({
  selector: 'ng-template[cckLoadingView]',
  exportAs: 'cckLoadingView',
})
export class CckLoadingView {
  /** The template that replaces the default content of the loading view. @internal */
  readonly _template: TemplateRef<unknown> = inject<TemplateRef<unknown>>(TemplateRef);

  /**
   * Whether the template has no content at all, so the component renders no loading view. The content is created once,
   * off the document, to find out. It works on the server too. @internal
   */
  readonly _isEmpty: Signal<boolean> = computed(() =>
    untracked(() => {
      const view = this._template.createEmbeddedView(undefined);
      const empty = view.rootNodes.length === 0;
      view.destroy();
      return empty;
    }),
  );
}
