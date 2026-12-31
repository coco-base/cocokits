import {
  Component,
  DestroyRef,
  afterNextRender,
  ElementRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { CckAttrs, IdGenerator, bindAttrs, injectPartIconName, listenLast } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import type { SelectItem } from '@cocokits/machines/select';
import { hasInteractiveContent } from '@cocokits/utils';
import { injectCckAutocomplete } from './autocomplete';
import { CckAutocompleteOptionGroup } from './autocomplete-option-group';

/**
 * One choice in the list of an Autocomplete. Its `value` is the value that the input holds when the user chooses it. You write the text of the option inside it; the text is also what the filter reads.
 *
 * The content must not be interactive. A mark that shows the choice is made for you: a check, or a box with `multiple`. A `cck-autocomplete-option-leading` goes before the text and a `cck-autocomplete-option-description` after it, wherever you write them in the option. The filter and the label of the option use its text, without the leading part and the description.
 *
 * @example
 * <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
 * @typeParam T - The type of the value. The default is `string`.
 * @cckPart option
 * @cckPart optionIndicator
 * @cckPart optionContent
 * @cckSlot default - The text of the option. When not set, the option shows no text.
 */
@Component({
  selector: 'cck-autocomplete-option',
  exportAs: 'cckAutocompleteOption',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckSvgIcon],
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.aria-selected]': 'props()["aria-selected"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.aria-describedby]': 'props()["aria-describedby"] ?? null',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[attr.value]': 'null',
    '[attr.disabled]': 'null',
    '[attr.data-selected]': 'props()["data-selected"]',
    '[attr.data-highlighted]': 'props()["data-highlighted"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '(pointermove)': 'props().onPointerMove($event)',
  },
  template: `
    <span
      [class]="parts().optionIndicator.class"
      [attr.aria-hidden]="parts().optionIndicator['aria-hidden']"
      [cckAttrs]="_root._theme().optionIndicator"
    >
      @if (props()['data-selected'] !== undefined) {
        <cck-svg-icon [iconName]="indicatorIconName()" />
      }
    </span>
    <ng-content select="cck-autocomplete-option-leading" />
    <span [class]="parts().optionContent.class" [cckAttrs]="_root._theme().optionContent"><ng-content /></span>
    <ng-content select="cck-autocomplete-option-description" />
  `,
})
export class CckAutocompleteOption<T = string> implements OnInit {
  /**
   * The value of the option. The input holds it when the user chooses the option. `null` stands for no value: choosing the option leaves the input empty.
   * @cckSemantic autocomplete.option.value
   */
  readonly value = input.required<T | null | undefined>();

  /**
   * The `id` of the option element. The input uses it as `aria-activedescendant` while the option is highlighted. When not set, an id is made for you.
   * @cckSemantic autocomplete.option.id
   * @defaultValue generated
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * Whether the option is disabled. The user cannot choose it, and keys skip it. A disabled group also disables it.
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly _root = injectCckAutocomplete<unknown>('cck-autocomplete-option');
  private readonly group = inject(CckAutocompleteOptionGroup, { optional: true });
  private readonly key = inject(IdGenerator).getId(autocompleteAnatomy.classes.option);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly isDisabled = computed(() => {
    this._root._labelVersion();
    return (
      this.disabled() || this.group?.disabled() === true || this._root._isDisabledByConfig(this.value(), this.label())
    );
  });
  /** How many description parts are mounted in the option. @internal */
  readonly _descriptions = signal(0);
  private readonly hasDescription = computed(() => this._descriptions() > 0);
  /** What the machine reads of the option. @internal */
  readonly _item = computed<SelectItem<unknown>>(() => ({
    key: this.key,
    value: this.value(),
    disabled: this.isDisabled(),
    id: this.id(),
    hasDescription: this.hasDescription(),
  }));
  protected readonly parts = this._root.parts;
  /** The theme's icon when registered, else the default; the part shows it while the option is selected. */
  protected readonly indicatorIconName = injectPartIconName(autocompleteAnatomy.block, 'optionIndicator');
  protected readonly props = computed(() => this._root.parts().option(this._item()));

  private unregister: (() => void) | undefined;

  /** The trimmed text of the content, read from the document. */
  private label(): string {
    return this.element.querySelector(`.${autocompleteAnatomy.classes.optionContent}`)?.textContent.trim() ?? '';
  }

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.unregister?.();
      this.group?._removeOption(this.key);
    });
    this.group?._addOption(this.key);
    bindAttrs(this.element, () => this._root._theme().option);
    afterNextRender(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (hasInteractiveContent(this.element)) {
        console.warn(
          'CocoKits: an AutocompleteOption holds a focusable or interactive element. An option is not interactive: use plain text and markup.',
        );
      }
    });
    // After the author's own listeners, so a `preventDefault()` there vetoes the choice.
    listenLast(this.element, 'click', (event) => {
      this.props().onClick(event);
    });
  }

  /** Registers once the inputs are set: the input reads the value of every registered option. */
  ngOnInit(): void {
    this.unregister = this._root._registerOption({
      key: this.key,
      element: this.element,
      option: this,
      value: this.value,
      id: this.id,
      disabled: this.isDisabled,
      hasDescription: this.hasDescription,
      label: () => this.label(),
    });
  }
}
