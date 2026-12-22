import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckAutocomplete } from './autocomplete';

/**
 * A line between options or groups. It is decorative: assistive technology skips it, and keys never stop on it.
 *
 * @example
 * <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
 * <cck-autocomplete-separator></cck-autocomplete-separator>
 * <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
 * @cckPart separator
 */
@Directive({
  selector: 'cck-autocomplete-separator',
  exportAs: 'cckAutocompleteSeparator',
  host: {
    '[class]': 'root.parts().separator.class',
    '[attr.aria-hidden]': 'root.parts().separator["aria-hidden"]',
  },
})
export class CckAutocompleteSeparator {
  protected readonly root = injectCckAutocomplete<unknown>('cck-autocomplete-separator');

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().separator);
  }
}
