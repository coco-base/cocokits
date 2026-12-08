import { Component, ElementRef, ViewEncapsulation, computed, inject, input } from '@angular/core';
import { bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import type { CckAutocomplete } from './autocomplete';

/**
 * A button that empties the value and the text of the Autocomplete and puts the focus back in the input. It is
 * `hidden` while there is nothing to clear. Link it to the panel with a template reference, and place it where you
 * like, for example in the `cck-suffix` of a form field.
 *
 * The button is not a tab stop. A single value is cleared by emptying the text. With `multiple`, your own controls
 * remove values. The name of the button is `labels.clear`. It holds the `clear` part icon unless you write your
 * own content.
 *
 * @example
 * <button [cckAutocompleteClearFor]="auto"></button>
 * @cckPart clear
 * @cckSlot default - The icon of the button. When not set, the button shows the icon of the theme.
 */
@Component({
  selector: 'button[cckAutocompleteClearFor]',
  exportAs: 'cckAutocompleteClear',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.tabindex]': 'props().tabIndex',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[attr.cckautocompleteclearfor]': 'null',
    '(mousedown)': 'props().onMouseDown($event)',
    '(click)': 'props().onClick($event)',
  },
  template: ` <ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content> `,
})
export class CckAutocompleteClear<V = string> {
  /**
   * The panel whose input this button clears. Pass the template reference of the `cck-autocomplete`.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly cckAutocompleteClearFor = input.required<CckAutocomplete<V>>();

  /** The theme's icon when registered, else the default; the button shows it when it has no content of its own. */
  protected readonly iconName = injectPartIconName(autocompleteAnatomy.block, 'clear');
  protected readonly props = computed(() => this.cckAutocompleteClearFor().parts().clear);

  constructor() {
    bindAttrs(
      inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
      () => this.cckAutocompleteClearFor()._theme().clear,
    );
  }
}
