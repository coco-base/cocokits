import { DestroyRef, Directive, ElementRef, afterNextRender, computed, inject, input } from '@angular/core';
import { injectZoneBoundary } from '@cocokits/angular-core';
import { connectSegmentInput } from '@cocokits/cdk/focus';
import { completesSegment, type FieldSegment } from '@cocokits/machines/date-field';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { isComposingKey } from './segmented-field-helpers';
import { CCK_SEGMENTED_FIELD } from './segmented-field-host';

/**
 * One segment of a segmented field. It adds no element: it sets the `id`, class, role, ARIA, `data-*`, `tabindex`
 * and `contenteditable` of the `span` it sits on, and listens to its keys, text input and focus. The block's
 * template writes the loop: `@for (segment of segments(); track segment.id) { <span [cckFieldSegment]="segment">{{ segment.text }}</span> }`.
 *
 * Not for direct use outside CocoKits blocks.
 * @internal
 */
@Directive({
  selector: '[cckFieldSegment]',
  host: {
    '[attr.id]': 'props().id',
    '[class]': 'props().class',
    '[attr.data-type]': 'props()["data-type"]',
    '[attr.data-placeholder]': 'props()["data-placeholder"]',
    '[attr.role]': 'props().role',
    '[attr.tabindex]': 'props().tabindex',
    '[attr.contenteditable]': 'props().contenteditable',
    '[attr.inputmode]': 'props().inputmode',
    '[attr.spellcheck]': 'props().spellcheck',
    '[attr.autocorrect]': 'props().autocorrect',
    '[attr.aria-hidden]': 'props()["aria-hidden"]',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-valuenow]': 'props()["aria-valuenow"]',
    '[attr.aria-valuemin]': 'props()["aria-valuemin"]',
    '[attr.aria-valuemax]': 'props()["aria-valuemax"]',
    '[attr.aria-valuetext]': 'props()["aria-valuetext"]',
    '[attr.aria-invalid]': 'props()["aria-invalid"]',
    '[attr.aria-required]': 'props()["aria-required"]',
    '[attr.aria-readonly]': 'props()["aria-readonly"]',
    '[attr.aria-disabled]': 'props()["aria-disabled"]',
    '[attr.aria-describedby]': 'props()["aria-describedby"]',
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'field._onSegmentFocus(segment())',
  },
})
export class CckFieldSegment {
  /** The segment this element shows. */
  readonly segment = input.required<FieldSegment>({ alias: 'cckFieldSegment' });

  protected readonly field = inject(CCK_SEGMENTED_FIELD);
  protected readonly props = computed(() => this.field._segmentProps(this.segment()));

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    const zone = injectZoneBoundary();
    // The unit is a part of the id that the block tracks by, so one element keeps its unit.
    afterNextRender(() => {
      if (!this.segment().isEditable) return;
      const disconnect = connectSegmentInput(element, {
        text: () => this.segment().text,
        type: (text, event) => {
          zone.inside(() => {
            this.field._onSegmentType(text, event, this.segment());
          });
        },
        isComplete: (text) => completesSegment(this.segment(), text, this.field._context()),
        remove: (key, event) => {
          zone.inside(() => {
            this.field._onSegmentKey(key, event, this.segment());
          });
        },
      });
      destroyRef.onDestroy(disconnect);
    });
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (!isComposingKey(event)) this.field._onSegmentKeyDown(event, this.segment());
  }
}

/**
 * The hidden native text input of a segmented field. It carries the value as text for a native form, and its
 * `required`, `name`, `form` and `disabled`. The block renders it after the last segment while the field has a `name`.
 *
 * Not for direct use outside CocoKits blocks.
 * @internal
 */
@Directive({
  selector: 'input[cckFieldHiddenInput]',
  host: {
    type: 'text',
    tabindex: '-1',
    'aria-hidden': 'true',
    autocomplete: 'off',
    '[attr.style]': 'style',
    '[attr.name]': 'props().name ?? null',
    '[attr.form]': 'props().form ?? null',
    '[attr.required]': 'props().required ? "" : null',
    '[attr.disabled]': 'props().disabled ? "" : null',
    // A form reset gives the input the value of its attribute.
    '[attr.value]': 'text()',
    '[value]': 'text()',
    '(invalid)': 'field._onHiddenInvalid($event)',
  },
})
export class CckFieldHiddenInput {
  /** The text the input holds. */
  readonly text = input.required<string>({ alias: 'cckFieldHiddenInput' });

  protected readonly style = visuallyHiddenStyleText;
  protected readonly field = inject(CCK_SEGMENTED_FIELD);
  protected readonly props = this.field._hiddenProps;
}
