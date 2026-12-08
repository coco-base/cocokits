import { Directive, ElementRef, computed, inject, input } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { applyNumberFieldEdit, isNumberFieldEditAllowed } from '@cocokits/machines/number-field';
import { injectCckNumberField } from './number-field';

/**
 * The text input of a Number field. It shows the number in the format of the locale and is the only tab stop of the field.
 *
 * @remarks It has `role="spinbutton"` and the value attributes. Put it inside `cck-number-field`; the buttons go before or after it, in the order you want.
 *
 * Name it with the label of a form field, `aria-label` or `aria-labelledby`. `placeholder`, `aria-label` and `aria-labelledby` are plain attributes of the element. The `id` of the Number field becomes its id.
 *
 * @example
 * <cck-number-field [(value)]="price"><input cckNumberFieldInput aria-label="Price" placeholder="0" /></cck-number-field>
 * @cckPart input
 */
@Directive({
  selector: 'input[cckNumberFieldInput]',
  exportAs: 'cckNumberFieldInput',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.role]': 'props().role',
    '[attr.id]': 'props().id ?? null',
    '[value]': 'root._text()',
    '[attr.autocomplete]': 'props().autocomplete',
    '[attr.autocorrect]': 'props().autocorrect',
    '[attr.spellcheck]': 'props().spellcheck',
    '[attr.inputmode]': 'inputMode()',
    '[attr.form]': 'props().form ?? null',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.readonly]': 'props().readonly ? "" : null',
    '[attr.aria-valuenow]': 'props()["aria-valuenow"] ?? null',
    '[attr.aria-valuemin]': 'props()["aria-valuemin"] ?? null',
    '[attr.aria-valuemax]': 'props()["aria-valuemax"] ?? null',
    '[attr.aria-valuetext]': 'props()["aria-valuetext"] ?? null',
    '[attr.aria-required]': 'props()["aria-required"] ?? null',
    '[attr.aria-invalid]': 'props()["aria-invalid"] ?? null',
    '[attr.aria-describedby]': 'describedBy()',
    '(beforeinput)': 'onBeforeInput($event)',
    '(input)': 'root._onType(element.value)',
    '(keydown)': 'root._onKeyDown($event)',
    '(focus)': 'root._onFocus()',
    '(blur)': 'root._onInputBlur($event)',
  },
})
export class CckNumberFieldInput {
  /**
   * The `inputmode` of the input, which picks the on-screen keyboard. It wins over the rule of the field. When not set, the rule gives `numeric`, `decimal` or `text`.
   * @remarks `min` of 0 or more gives `numeric` when the format has no fraction digits, else `decimal`. Any other case gives `text`, because a phone keypad may have no minus key.
   * @cckSemantic number-field.input.inputMode
   */
  readonly inputmode = input<string | undefined>(undefined);

  /**
   * The ids of the elements that describe the input. They come first in `aria-describedby`. When not set, the input has only the ids of the field and of a form field's hints and errors.
   * @cckSemantic number-field.input.ariaDescribedBy
   */
  readonly ariaDescribedBy = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  protected readonly root = injectCckNumberField('input[cckNumberFieldInput]');
  protected readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  protected readonly props = computed(() => this.root.parts().input);
  protected readonly inputMode = computed(() => this.inputmode() ?? this.props().inputmode);
  protected readonly describedBy = computed(
    () => [this.ariaDescribedBy(), this.props()['aria-describedby']].filter(Boolean).join(' ') || null,
  );

  constructor() {
    bindAttrs(this.element, () => this.root._theme().input);
    this.root._input.set(this.element);
  }

  /** The typing filter: an edit whose text cannot become a number is canceled. */
  protected onBeforeInput(event: InputEvent): void {
    const { element } = this;
    const inserted = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
    const nextText = applyNumberFieldEdit(
      element.value,
      element.selectionStart ?? element.value.length,
      element.selectionEnd ?? element.value.length,
      inserted,
    );
    if (
      !isNumberFieldEditAllowed(
        { inputType: event.inputType, isComposing: event.isComposing, nextText },
        this.root._rules(),
      )
    ) {
      event.preventDefault();
    }
  }
}
