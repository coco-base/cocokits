import {
  Component,
  DestroyRef,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
} from '@angular/core';
import { bindAttrs, injectPartIconName } from '@cocokits/angular-core';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { createStepRepeat, numberFieldAnatomy, type NumberFieldDirection } from '@cocokits/machines/number-field';
import { injectCckNumberField } from './number-field';

/** The shared setup of the two buttons: their props, the default icon and the hold-to-repeat. */
function useStepper(direction: NumberFieldDirection, selector: string, ownDisabled: () => boolean) {
  const root = injectCckNumberField(selector);
  const element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  const destroyRef = inject(DestroyRef);
  const props = computed(() => root.parts()[direction]);
  const blocked = computed(() => ownDisabled() || props().disabled === true);
  bindAttrs(element, () => root._theme()[direction]);
  afterNextRender(() => {
    destroyRef.onDestroy(
      createStepRepeat(element, {
        step: (event) => root._step(direction, event),
        focusInput: () => {
          root.focus();
        },
        isDisabled: blocked,
      }),
    );
  });
  return {
    props,
    blocked,
    // The theme's icon when registered, else the default; drawn when you give no content.
    iconName: injectPartIconName(numberFieldAnatomy.block, direction),
  };
}

/**
 * The button that adds `step` to the value. A press steps at once; holding it repeats after 400 ms, every 60 ms.
 *
 * @remarks It is not in the tab order: the input steps with Arrow Up. It is disabled at `max` and while the field is disabled or read-only. Its accessible name is the `increment` label of the field, the config or the English `Increase`.
 *
 * Leave it empty to draw the icon the theme names for it, else a plus, or put your own text or icon in it.
 *
 * @example
 * <button cckNumberFieldIncrement></button>
 * @cckPart increment
 * @cckSlot default - The content of the button. When not set, the button draws the default icon.
 */
@Component({
  selector: 'button[cckNumberFieldIncrement]',
  exportAs: 'cckNumberFieldIncrement',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'stepper.props().class',
    '[attr.type]': 'stepper.props().type',
    '[attr.tabindex]': 'stepper.props().tabindex',
    '[attr.aria-label]': 'stepper.props()["aria-label"]',
    '[attr.disabled]': 'stepper.blocked() ? "" : null',
    '[attr.data-disabled]': 'stepper.blocked() ? "" : null',
  },
  template: `<ng-content><cck-svg-icon [iconName]="stepper.iconName()" /></ng-content>`,
})
export class CckNumberFieldIncrement {
  /**
   * Whether the button cannot step. The field also disables it while it is disabled or read-only, and at `max`.
   * @cckSemantic number-field.increment.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly stepper = useStepper('increment', 'button[cckNumberFieldIncrement]', () => this.disabled());
}

/**
 * The button that subtracts `step` from the value. A press steps at once; holding it repeats after 400 ms, every 60 ms.
 *
 * @remarks It is not in the tab order: the input steps with Arrow Down. It is disabled at `min` and while the field is disabled or read-only. Its accessible name is the `decrement` label of the field, the config or the English `Decrease`.
 *
 * Leave it empty to draw the icon the theme names for it, else a minus, or put your own text or icon in it.
 *
 * @example
 * <button cckNumberFieldDecrement></button>
 * @cckPart decrement
 * @cckSlot default - The content of the button. When not set, the button draws the default icon.
 */
@Component({
  selector: 'button[cckNumberFieldDecrement]',
  exportAs: 'cckNumberFieldDecrement',
  encapsulation: ViewEncapsulation.None,
  imports: [CckSvgIcon],
  host: {
    '[class]': 'stepper.props().class',
    '[attr.type]': 'stepper.props().type',
    '[attr.tabindex]': 'stepper.props().tabindex',
    '[attr.aria-label]': 'stepper.props()["aria-label"]',
    '[attr.disabled]': 'stepper.blocked() ? "" : null',
    '[attr.data-disabled]': 'stepper.blocked() ? "" : null',
  },
  template: `<ng-content><cck-svg-icon [iconName]="stepper.iconName()" /></ng-content>`,
})
export class CckNumberFieldDecrement {
  /**
   * Whether the button cannot step. The field also disables it while it is disabled or read-only, and at `min`.
   * @cckSemantic number-field.decrement.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly stepper = useStepper('decrement', 'button[cckNumberFieldDecrement]', () => this.disabled());
}
