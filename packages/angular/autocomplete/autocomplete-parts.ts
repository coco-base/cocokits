import { Component, DestroyRef, Directive, ElementRef, ViewEncapsulation, computed, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { injectCckAutocomplete } from './autocomplete';
import { CckAutocompleteOption } from './autocomplete-option';

/**
 * The message the list shows while no option matches the text. The part is in the list while it is open, and its
 * text shows only while no option is visible. Without it, the list is hidden while no option matches.
 *
 * @example
 * <cck-autocomplete-empty>No dish matches.</cck-autocomplete-empty>
 * @cckPart empty
 * @cckSlot default - The message. When not set, the part is empty.
 */
@Component({
  selector: 'cck-autocomplete-empty',
  exportAs: 'cckAutocompleteEmpty',
  encapsulation: ViewEncapsulation.None,
  host: {
    '[class]': 'root.parts().empty.class',
    '[attr.role]': 'root.parts().empty.role',
  },
  // The status element stays in the DOM while the list is open; the text is inserted when nothing matches.
  template: `
    @if (shown()) {
      <ng-content />
    }
  `,
})
export class CckAutocompleteEmpty {
  protected readonly root = injectCckAutocomplete<unknown>('cck-autocomplete-empty');
  protected readonly shown = computed(() => this.root.parts().content['data-empty'] !== undefined);

  constructor() {
    const root = this.root;
    root._empties.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => {
      root._empties.update((count) => count - 1);
    });
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => root._theme().empty);
  }
}

/**
 * A second line of text under the text of an option. The option is described by it: the option points at it with `aria-describedby`.
 *
 * @example
 * <cck-autocomplete-option value="pro">Pro<cck-autocomplete-option-description>For teams</cck-autocomplete-option-description></cck-autocomplete-option>
 * @cckPart optionDescription
 * @cckSlot default - The text. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-autocomplete-option-description',
  exportAs: 'cckAutocompleteOptionDescription',
  host: { '[class]': 'props().class', '[id]': 'props().id' },
})
export class CckAutocompleteOptionDescription {
  private readonly option = inject(CckAutocompleteOption);
  private readonly root = injectCckAutocomplete<unknown>('cck-autocomplete-option-description');
  protected readonly props = computed(() => this.root.parts().optionDescription(this.option._item()));

  constructor() {
    const option = this.option;
    option._descriptions.update((count) => count + 1);
    inject(DestroyRef).onDestroy(() => {
      option._descriptions.update((count) => count - 1);
    });
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().optionDescription);
  }
}

/**
 * Content before the text of an option, such as an icon or an avatar. It is decorative, so it has `aria-hidden`: the text of the option names the option.
 *
 * @example
 * <cck-autocomplete-option value="pro"><cck-autocomplete-option-leading><cck-svg-icon iconName="heart" /></cck-autocomplete-option-leading>Pro</cck-autocomplete-option>
 * @cckPart optionLeading
 * @cckSlot default - The icon or the avatar. When not set, the part is empty.
 */
@Directive({
  selector: 'cck-autocomplete-option-leading',
  exportAs: 'cckAutocompleteOptionLeading',
  host: {
    '[class]': 'root.parts().optionLeading.class',
    '[attr.aria-hidden]': 'root.parts().optionLeading["aria-hidden"]',
  },
})
export class CckAutocompleteOptionLeading {
  protected readonly root = injectCckAutocomplete<unknown>('cck-autocomplete-option-leading');

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().optionLeading);
  }
}
