import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { CckAttrs, IdGenerator, bindAttrs } from '@cocokits/angular-core';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import type { SelectGroupItem } from '@cocokits/machines/select';
import { injectCckAutocomplete } from './autocomplete';

/**
 * A group of options with a label. Disabling the group disables every option in it. The label is the `label` text, or your own markup.
 *
 * For markup, put a `cckAutocompleteOptionGroupLabel` template inside the group. The markup must not be interactive.
 *
 * @example
 * <cck-autocomplete-option-group label="Desserts">
 *   <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
 * </cck-autocomplete-option-group>
 * @cckPart optionGroup
 * @cckSection optionGroupLabel label label
 * @cckSlot default - The options of the group. When not set, the group is empty.
 * @cckSlot label ng-template[cckAutocompleteOptionGroupLabel] - Your own markup for the label, in place of the `label` text. When not set, the label shows the `label` text.
 */
@Component({
  selector: 'cck-autocomplete-option-group',
  exportAs: 'cckAutocompleteOptionGroup',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, NgTemplateOutlet],
  host: {
    '[class]': 'props().class',
    '[attr.role]': 'props().role',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[attr.label]': 'null',
    '[attr.disabled]': 'null',
  },
  template: `
    <div [class]="labelProps().class" [attr.id]="labelProps().id" [cckAttrs]="_root._theme().optionGroupLabel">
      @if (_labelTemplate(); as template) {
        <ng-container [ngTemplateOutlet]="template" [ngTemplateOutletContext]="labelContext" />
      } @else {
        {{ label() }}
      }
    </div>
    <ng-content />
  `,
})
export class CckAutocompleteOptionGroup {
  /**
   * The text of the label of the group. When not set, the group has no label text. To write markup, use the `cckAutocompleteOptionGroupLabel` template.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @defaultValue ''
   */
  readonly label = input('');

  /**
   * Whether the group is disabled. The user cannot choose its options.
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly _root = injectCckAutocomplete<unknown>('cck-autocomplete-option-group');
  /** @internal */
  readonly _labelTemplate = signal<TemplateRef<object> | null>(null);

  protected readonly labelContext = {};
  private readonly key = inject(IdGenerator).getId(autocompleteAnatomy.classes.optionGroup);
  private readonly optionKeys = signal<readonly string[]>([]);
  private readonly item = computed<SelectGroupItem>(() => ({
    key: this.key,
    disabled: this.disabled(),
    itemKeys: this.optionKeys(),
  }));
  protected readonly props = computed(() => this._root.parts().optionGroup(this.item()));
  protected readonly labelProps = computed(() => this._root.parts().optionGroupLabel(this.item()));

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this._root._theme().optionGroup);
  }

  /**
   * An option of this group exists: with a search, the group hides while none of its options matches.
   *
   * @param key - The key of the option.
   * @internal
   */
  _addOption(key: string): void {
    this.optionKeys.update((keys) => [...keys, key]);
  }

  /**
   * An option of this group is gone.
   *
   * @param key - The key of the option.
   * @internal
   */
  _removeOption(key: string): void {
    this.optionKeys.update((keys) => keys.filter((candidate) => candidate !== key));
  }
}

/**
 * Your own markup for the label of an option group, in place of the `label` text.
 *
 * The group uses this template instead of the text of the `label` input. The markup must not be interactive.
 *
 * @example
 * <cck-autocomplete-option-group>
 *   <ng-template cckAutocompleteOptionGroupLabel><b>Desserts</b></ng-template>
 *   <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
 * </cck-autocomplete-option-group>
 * @cckTemplate ng-template[cckAutocompleteOptionGroupLabel]
 */
@Directive({ selector: 'ng-template[cckAutocompleteOptionGroupLabel]', exportAs: 'cckAutocompleteOptionGroupLabel' })
export class CckAutocompleteOptionGroupLabel {
  private readonly group = inject(CckAutocompleteOptionGroup);
  private readonly template = inject<TemplateRef<object>>(TemplateRef);

  constructor() {
    this.group._labelTemplate.set(this.template);
    inject(DestroyRef).onDestroy(() => {
      this.group._labelTemplate.update((current) => (current === this.template ? null : current));
    });
  }
}
