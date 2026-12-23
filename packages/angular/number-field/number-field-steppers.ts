import {
  Component,
  DestroyRef,
  Directive,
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

/**
 * What the Increment and the Decrement button share. Not for direct use.
 *
 * Its hold-to-repeat listeners are the row "Hold-to-repeat of a Number field stepper" of the Exceptions table of
 * `host-bindings-and-data-attrs.md`: `createStepRepeat` adds them after the first render and removes them with the
 * button.
 * @internal
 */
@Directive({
  host: {
    '[class]': 'props().class',
    '[attr.type]': 'props().type',
    '[attr.tabindex]': 'props().tabindex',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.disabled]': 'blocked() ? "" : null',
    '[attr.data-disabled]': 'blocked() ? "" : null',
  },
})
export abstract class CckNumberFieldStepper {
  /**
   * Whether the button cannot step. The field also disables it while it is disabled or read-only, and at its limit:
   * `max` for Increment, `min` for Decrement.
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** The part this button is. A method, so the fields of this class can read it. @internal */
  protected abstract direction(): NumberFieldDirection;

  /** The selector of this button, for the error message. @internal */
  protected abstract selector(): string;

  private readonly root = injectCckNumberField(this.selector());

  /** The props of the button. @internal */
  protected readonly props = computed(() => this.root.parts()[this.direction()]);

  /** Whether the button cannot step now. @internal */
  protected readonly blocked = computed(() => this.disabled() || this.props().disabled === true);

  /** The theme's icon when registered, else the default; drawn when you give no content. @internal */
  protected readonly iconName = injectPartIconName(numberFieldAnatomy.block, this.direction());

  constructor() {
    const element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    bindAttrs(element, () => this.root._theme()[this.direction()]);
    afterNextRender(() => {
      destroyRef.onDestroy(
        createStepRepeat(element, {
          step: (event) => this.root._step(this.direction(), event),
          focusInput: () => {
            this.root.focus();
          },
          isDisabled: this.blocked,
        }),
      );
    });
  }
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
  template: '<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>',
})
export class CckNumberFieldIncrement extends CckNumberFieldStepper {
  protected override direction() {
    return 'increment' as const;
  }

  protected override selector() {
    return 'button[cckNumberFieldIncrement]';
  }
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
  template: '<ng-content><cck-svg-icon [iconName]="iconName()" /></ng-content>',
})
export class CckNumberFieldDecrement extends CckNumberFieldStepper {
  protected override direction() {
    return 'decrement' as const;
  }

  protected override selector() {
    return 'button[cckNumberFieldDecrement]';
  }
}
