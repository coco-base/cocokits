import { Directive, ElementRef, inject } from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { CckSlider } from './slider';

/**
 * The text of the value of a slider, in a native `<output>`: the formatted number, or for a range the text of `labels.range` ("20 – 80"). It is optional; place it inside `cck-slider` after the thumbs.
 *
 * The slider already speaks its value, so the output is not live. It points at the inputs with `for`.
 *
 * @example
 * <cck-slider [(value)]="volume" aria-label="Volume">
 *   <input cckSliderThumb />
 *   <output cckSliderValue></output>
 * </cck-slider>
 * @cckPart value
 */
@Directive({
  selector: 'output[cckSliderValue]',
  exportAs: 'cckSliderValue',
  host: {
    '[class]': 'root._parts().value.class',
    '[attr.data-orientation]': 'root._parts().value["data-orientation"]',
    '[attr.data-disabled]': 'root._parts().value["data-disabled"]',
    '[attr.for]': 'root._parts().value.for',
    '[attr.aria-live]': 'root._parts().value["aria-live"]',
    '[textContent]': 'root._parts().valueText',
  },
})
export class CckSliderValue {
  protected readonly root = inject(CckSlider);

  constructor() {
    bindAttrs(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement, () => this.root._theme().value);
  }
}
