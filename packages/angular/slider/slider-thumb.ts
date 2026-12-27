import {
  DestroyRef,
  Directive,
  ElementRef,
  afterRenderEffect,
  HostAttributeToken,
  computed,
  inject,
  input,
} from '@angular/core';
import { bindAttrs, listenLast } from '@cocokits/angular-core';
import type { SliderThumbAuthor } from '@cocokits/machines/slider';
import { CckSlider, type SliderThumbRegistration } from './slider';

/**
 * One thumb of a slider: the native `<input type="range">` you write inside `cck-slider`. Use `cckSliderThumb` for the one thumb of a slider with a number, and `cckSliderStartThumb` and `cckSliderEndThumb` for the two thumbs of a range.
 *
 * The thumb has no value of its own: the value is the `value` of the slider. The slider sets the `min`, `max`, `step` and `value` of the input, so a thumb never passes its neighbour. Name a thumb with `aria-label` or `aria-labelledby`; a thumb of a range with no name is named "Minimum" or "Maximum".
 *
 * @example
 * <cck-slider [(value)]="range" aria-label="Price">
 *   <input cckSliderStartThumb aria-label="Lowest price" />
 *   <input cckSliderEndThumb aria-label="Highest price" />
 * </cck-slider>
 * @cckPart thumb
 */
@Directive({
  selector: 'input[cckSliderThumb], input[cckSliderStartThumb], input[cckSliderEndThumb]',
  exportAs: 'cckSliderThumb',
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.id]': 'props().id',
    '[attr.name]': 'props().name ?? null',
    '[attr.form]': 'props().form ?? null',
    '[attr.min]': 'props().min',
    '[attr.max]': 'props().max',
    '[attr.step]': 'props().step',
    '[attr.value]': 'props().value',
    '[attr.disabled]': 'props().disabled ? "" : null',
    '[attr.aria-orientation]': 'props()["aria-orientation"] ?? null',
    '[attr.aria-readonly]': 'props()["aria-readonly"] ?? null',
    '[attr.aria-valuetext]': 'props()["aria-valuetext"] ?? null',
    '[attr.aria-label]': 'props()["aria-label"] ?? null',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"] ?? null',
    '[attr.aria-invalid]': 'props()["aria-invalid"] ?? null',
    '[attr.aria-describedby]': 'props()["aria-describedby"] ?? null',
    '(input)': 'props().onInput($event)',
    '(change)': 'props().onChange($event)',
  },
})
export class CckSliderThumb implements SliderThumbRegistration {
  private readonly root = inject(CckSlider);

  /** @internal */
  readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  /** @internal */
  readonly _isEnd = inject(new HostAttributeToken('cckSliderEndThumb'), { optional: true }) !== null;

  /**
   * The `id` of the input. When not set, the first input takes the `id` of the slider or of its form field, and the other gets a generated id.
   * @cckSemantic slider.thumb.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The `name` of the input in `FormData`. It wins over the `name` of the slider. When not set, the input takes the `name` of the slider.
   * @cckSemantic slider.thumb.name
   */
  readonly name = input<string | undefined>(undefined);

  /**
   * The accessible name of the input, as `aria-label`. When not set, a thumb of a range is named "Minimum" or "Maximum", and a single thumb takes the name of the slider.
   * @cckSemantic slider.thumb.aria-label
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the input, as `aria-labelledby`. When not set, the input takes the `aria-labelledby` of the slider, or it has none.
   * @cckSemantic slider.thumb.aria-labelledby
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The spoken text of the value, as `aria-valuetext`. It wins over the text the slider formats from its `format`. When not set, the formatted text is used, or none without `format`.
   * @cckSemantic slider.thumb.aria-valuetext
   */
  readonly ariaValueText = input<string | undefined>(undefined, { alias: 'aria-valuetext' });

  /** @internal */
  readonly _author = computed<SliderThumbAuthor>(() => ({
    id: this.id(),
    name: this.name(),
    ariaLabel: this.ariaLabel(),
    ariaLabelledBy: this.ariaLabelledBy(),
    ariaValueText: this.ariaValueText(),
  }));

  protected readonly props = computed(() => this.root._parts().input(this.root._thumbIndex(this)));

  constructor() {
    const unregister = this.root._registerThumb(this);
    inject(DestroyRef).onDestroy(unregister);
    bindAttrs(this._element, () => this.root._theme().input);
    // After the consumer's own keydown listeners, so their `preventDefault()` vetoes the step. A key pressed before
    // hydration needs no replay: the browser moved the native input, and its replayed `input` event sets the value.
    listenLast(this._element, 'keydown', (event) => {
      this.props().onKeyDown(event as KeyboardEvent);
    });
    // The value property is written after the `min` and `max` attributes: the browser clamps it to the old limits otherwise.
    afterRenderEffect(() => {
      const shown = String(this.props().value);
      if (this._element.value !== shown) this._element.value = shown;
    });
  }
}
