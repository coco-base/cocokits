import {
  DestroyRef,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
} from '@angular/core';
import {
  afterReplay,
  checkNameWhenAttached,
  injectFormParticipation,
  listenLast,
  themeAttrs,
} from '@cocokits/angular-core';
import { CckToggleGroup } from '@cocokits/angular/toggle-group';
import { getToggleProps, toggleAnatomy } from '@cocokits/machines/toggle';
import { hasAccessibleName } from '@cocokits/utils';

/**
 * A button that stays pressed, such as bold, favourite or mute. It sits on a native `<button>`. A click, Enter or Space presses it or releases it.
 *
 * @remarks Its `type` is `button`. It has `aria-pressed`, always `true` or `false`. The label must not change with the state; change an icon instead. For a button with only an icon, write `aria-label`. In development a Toggle with no accessible name logs an error.
 *
 * The state is a model. Use `[(pressed)]` to read and change it, `[pressed]` to only set it, or no binding. `pressedChange` emits only after the user pressed it, never when the parent changes `pressed`. A click handler of yours that calls `preventDefault()` keeps the state.
 *
 * Inside a `cck-toggle-group`, the group owns the state. The Toggle is pressed while the value of the group holds its `value`. Its own `pressed` does nothing there, and it emits nothing of its own. Without a `value`, it can never be pressed there, and development logs an error. In a single group, the Toggle gets `role="radio"` and `aria-checked` instead of `aria-pressed`.
 *
 * A Toggle is not a form value. For a form value use a Switch, a Checkbox or a `cck-toggle-group`.
 *
 * @example
 * <button cckToggle aria-label="Bold" [(pressed)]="bold">B</button>
 * @cckPart root
 * @cckSlot default - The label or the icon of the Toggle. When not set, the Toggle is empty, so name it with `aria-label`.
 */
@Directive({
  selector: 'button[cckToggle]',
  exportAs: 'cckToggle',
  host: {
    type: 'button',
    '[class]': 'props().class',
    '[attr.role]': 'props().role ?? null',
    '[attr.aria-pressed]': 'props()["aria-pressed"] ?? null',
    '[attr.aria-checked]': 'props()["aria-checked"] ?? null',
    '[disabled]': 'props().disabled ?? false',
    '[attr.tabindex]': 'props().tabIndex ?? tabIndex() ?? null',
    '[attr.data-pressed]': 'props()["data-pressed"] ?? null',
    '[attr.data-disabled]': 'props()["data-disabled"] ?? null',
    '[attr.value]': 'null',
    '[attr.pressed]': 'null',
    '(click)': 'replayed($event)',
  },
})
export class CckToggle {
  private readonly host = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly group = inject(CckToggleGroup, { optional: true });

  /**
   * Whether the Toggle is pressed. Use `[(pressed)]` to read and change it.
   * @remarks Inside a `cck-toggle-group`, it does nothing: the group holds the state.
   * @cckSemantic toggle.pressed
   * @defaultValue false
   */
  readonly pressed = model(false);

  /**
   * Whether the user cannot use the Toggle. Tab skips it, and it sends no click. A disabled group or `fieldset` also disables it.
   * @cckSemantic toggle.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The value that identifies the Toggle in a `cck-toggle-group`. The Toggle is pressed while the value of the group holds it. When not set, the Toggle can never be pressed in a group.
   * @remarks Outside a group it does nothing. In a group, a Toggle without a value can never be pressed, and `''` counts as no value. The host does not get the attribute.
   * @cckSemantic toggle.value
   */
  readonly value = input<string | undefined>(undefined);

  /**
   * The native `tabindex` of the button, for example `-1` in a toolbar of your own with one tab stop. When not set, the button is a tab stop.
   * @remarks Bind it as `[tabindex]`. The Toggle does not read an `[attr.tabindex]` binding. Inside a `cck-toggle-group`, the group sets the tab stop.
   * @cckSemantic none
   * @cckParity Declared as an input.
   */
  readonly tabIndex = input<number | undefined, unknown>(undefined, {
    alias: 'tabindex',
    transform: (value) => (value === undefined || value === null ? undefined : numberAttribute(value)),
  });

  private readonly participation = injectFormParticipation({
    getValue: () => this.host.value,
    onReset: (event) => {
      this.group?._formReset(event);
    },
  });
  private readonly ownDisabled = computed(() => this.disabled() || this.participation.fieldsetDisabled());

  /** What the group gives this Toggle; `undefined` outside a group. */
  private readonly groupFacts = computed(() =>
    this.group?._factsFor({ value: this.value(), disabled: this.ownDisabled() }),
  );

  protected readonly props = computed(() =>
    getToggleProps({
      element: 'button',
      pressed: this.pressed(),
      disabled: this.ownDisabled(),
      group: this.groupFacts(),
    }),
  );

  constructor() {
    themeAttrs(toggleAnatomy); // applies the root part's theme attributes to the host
    if (this.group) {
      const unregister = this.group._register({
        element: this.host,
        value: this.value,
        disabled: this.ownDisabled,
        fieldsetDisabled: this.participation.fieldsetDisabled,
        clearSubmitted: () => {
          this.participation.clearSubmitted();
        },
      });
      inject(DestroyRef).onDestroy(unregister);
      effect(() => {
        if (!this.participation.submitted()) return;
        this.group?._submitAttempted();
        // The group keeps the fact; cleared here, the next submit is reported again.
        this.participation.clearSubmitted();
      });
    }
    // After the consumer's own click listeners, so their `preventDefault()` keeps the state.
    listenLast(this.host, 'click', this.activate);
    checkNameWhenAttached(
      () => this.host,
      (element) => {
        this.checkInDevelopment(element);
      },
    );
  }

  private readonly activate = (event: Event): void => {
    if (event.defaultPrevented || this.props().disabled) return;
    if (this.group) {
      const value = this.value();
      if (value !== undefined && value !== '') this.group._userPressed(value, event);
      return;
    }
    this.pressed.set(!this.pressed());
  };

  /** A click made before hydration reaches only a `host` listener; `listenLast` does not see it. */
  protected replayed(event: Event): void {
    afterReplay(event, this.activate);
  }

  private checkInDevelopment(element: HTMLButtonElement): void {
    if (!hasAccessibleName(element)) {
      console.error(
        'CocoKits: a Toggle has no accessible name. Put text inside it, or add an aria-label or an aria-labelledby that points to an element with text. The label must not change with the state.',
      );
    }
    if (this.group && (this.value() === undefined || this.value() === '')) {
      console.error('CocoKits: a Toggle in a Toggle group has no value, so it can never be pressed.');
    }
  }
}
