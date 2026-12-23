import { DestroyRef, Directive, ElementRef, computed, inject, input, numberAttribute } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { CckSlider, type SliderMarkRegistration } from './slider';

/**
 * One mark at a value of a slider, written as a child of `cck-slider`. Its content is its label.
 *
 * @remarks The slider draws the marks inside the track, in the place of the value, and marks one under the filled range as in range. A mark does not limit the value. A written mark replaces the marks of `showTickMarks`. A value outside `min` to `max` hides the mark and logs a warning in development.
 *
 * @example
 * <cck-slider [(value)]="level" aria-label="Level">
 *   <cck-slider-mark [value]="0">Low</cck-slider-mark>
 *   <cck-slider-mark [value]="100">High</cck-slider-mark>
 *   <input cckSliderThumb />
 * </cck-slider>
 * @cckPart mark
 * @cckSlot default - The label of the mark. When not set, the mark is a dot.
 */
@Directive({
  selector: 'cck-slider-mark',
  exportAs: 'cckSliderMark',
  host: {
    '[attr.value]': 'null',
    '[class]': 'props().class',
    '[attr.data-orientation]': 'props()["data-orientation"]',
    '[attr.data-disabled]': 'props()["data-disabled"]',
    '[attr.data-in-range]': 'props()["data-in-range"]',
    '[attr.hidden]': 'props().hidden ? "" : null',
    '[style]': 'props().style',
  },
})
export class CckSliderMark implements SliderMarkRegistration {
  private readonly root = inject(CckSlider);

  /**
   * The value the mark stands at. It need not be a step of the slider.
   * @cckSemantic slider.mark.value
   */
  readonly value = input.required<number, unknown>({ transform: numberAttribute });

  protected readonly props = computed(() => this.root._parts().mark(this.value()));

  constructor() {
    const unregister = this.root._registerMark(this);
    inject(DestroyRef).onDestroy(unregister);
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().mark);
  }
}
