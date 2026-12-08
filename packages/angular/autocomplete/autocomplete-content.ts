import {
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  inject,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import type { AutocompleteContentProps } from '@cocokits/machines/autocomplete';
import type { ThemeAttrs } from '@cocokits/shared';

/**
 * What the content part needs from the panel. A token, not the `CckAutocomplete` class: the panel imports this
 * file for its template, so importing the class here would be a cycle.
 *
 * @internal
 */
export interface AutocompleteContentHost {
  /** The props of the content part. */
  readonly _contentProps: Signal<AutocompleteContentProps>;
  /** The theme attributes of the content part. */
  readonly _contentTheme: Signal<ThemeAttrs>;
  /** The element of the content while it is rendered. */
  readonly _contentElement: WritableSignal<HTMLElement | null>;
}

/** Provided by `CckAutocomplete` for the content in its portal template. @internal */
export const CCK_AUTOCOMPLETE_CONTENT_HOST = new InjectionToken<AutocompleteContentHost>(
  'CCK_AUTOCOMPLETE_CONTENT_HOST',
);

/**
 * The listbox of the Autocomplete, inside the portal template of `CckAutocomplete`. It renders the content props
 * and registers its element with the panel. Internal.
 *
 * @internal
 */
@Directive({
  selector: '[cckAutocompleteContent]',
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.aria-multiselectable]': 'props()["aria-multiselectable"]',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[attr.data-state]': 'props()["data-state"]',
    '[attr.data-multiple]': 'props()["data-multiple"]',
    '[attr.data-empty]': 'props()["data-empty"] ?? null',
    '[attr.data-side]': 'props()["data-side"]',
    '[attr.data-align]': 'props()["data-align"]',
    '(mousedown)': 'props().onMouseDown($event)',
  },
})
export class CckAutocompleteContent {
  private readonly host = inject(CCK_AUTOCOMPLETE_CONTENT_HOST);
  protected readonly props = this.host._contentProps;

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    this.host._contentElement.set(element);
    inject(DestroyRef).onDestroy(() => {
      this.host._contentElement.update((current) => (current === element ? null : current));
    });
    bindAttrs(element, this.host._contentTheme);
  }
}
