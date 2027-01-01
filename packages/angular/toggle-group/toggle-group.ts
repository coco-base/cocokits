import {
  Component,
  ElementRef,
  ViewEncapsulation,
  afterEveryRender,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { domOrderedList, injectComponentConfig, themeAttrs } from '@cocokits/angular-core';
import {
  CCK_CONTROL_GROUP,
  CCK_FIELD_ZONE,
  CckControlGroupBase,
  handleHiddenInputInvalid,
  hiddenInputEntries,
  watchBoundControl,
} from '@cocokits/angular/form-control';
import { CckFormField } from '@cocokits/angular/form-field';
import type { FormFieldControlContext } from '@cocokits/machines/form-field';
import {
  TOGGLE_GROUP_NAME_WARNING,
  getToggleGroupProps,
  isSameToggleGroupValue,
  isToggleGroupValueShapeValid,
  toggleGroupAnatomy,
  transitionToggleGroup,
  type ToggleGroupChangeReason as MachineChangeReason,
  type ToggleGroupEvent,
  type ToggleGroupItem,
  type ToggleGroupOrientation as MachineOrientation,
  type ToggleGroupParts,
  type ToggleGroupState,
  type ToggleGroupToggleFacts,
} from '@cocokits/machines/toggle-group';
import type { ReasonValueChangeEvent } from '@cocokits/shared';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { CCK_TOGGLE_GROUP_CONFIG } from './toggle-group-config';

/** Why the value of a Toggle group changed. */
export type ToggleGroupChangeReason = MachineChangeReason;

/** Which arrow keys move between the Toggles of a group. */
export type ToggleGroupOrientation = MachineOrientation;

/**
 * What `valueChangeDetails` sends: the new `value`, the `reason` and the `event`.
 * @typeParam V - The type of the value. It comes from the `value` binding: a text, or a list with `multiple`. When nothing sets it, the value is a text, a list or `null`.
 */
export type ToggleGroupChangeDetails<V extends string | readonly string[] = string | readonly string[]> =
  ReasonValueChangeEvent<V | null, ToggleGroupChangeReason>;

/** What a Toggle tells the group about itself. @internal */
export interface CckToggleGroupRegistration {
  /** The Toggle's button. */
  readonly element: HTMLElement;
  /** The Toggle's value, which identifies it. */
  readonly value: Signal<string | undefined>;
  /** Whether the Toggle is disabled on its own. */
  readonly disabled: Signal<boolean>;
  /** Whether a disabling `fieldset` disables the Toggle. */
  readonly fieldsetDisabled: Signal<boolean>;
  /** Drops a submit of the owner form that the Toggle has not reported yet. */
  readonly clearSubmitted: () => void;
}

/**
 * A group of Toggles with one value. You write `button[cckToggle]` elements inside it, each with a `value`. The
 * group is the `radiogroup` element, or a `group` while `multiple`.
 *
 * A Toggle inside the group is pressed while the value of the group holds its `value`. Without `multiple`, the value is the `value` of the pressed Toggle, or `null` while none is pressed. With `multiple`, the value is a list, in the order the Toggles were pressed. A press on the pressed Toggle releases it, unless `disallowEmpty` keeps the last one pressed. The group works alone and inside a `cck-form-field`.
 *
 * Name the group. Inside a form field with a label, the label names it. Alone, write `aria-label` or `aria-labelledby` on it. In development the group warns while nothing names it.
 *
 * The group is one tab stop. Tab moves the focus to the first pressed Toggle, or to the first enabled one. The arrow keys of the orientation, Home and End move the focus between the enabled Toggles; they never change the value. Space and Enter press the focused Toggle.
 *
 * The value is a model. Use `[(value)]` to read and change it, `[value]` to only set it, or no binding. The group works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input for each pressed value, so `FormData`, `required`, `form` and form reset work. A form reset sets the value back to the value at the first render.
 *
 * @typeParam V - The type of the value. It comes from the `value` binding: a text, or a list with `multiple`. When nothing sets it, the value is a text, a list or `null`.
 * @example
 * <cck-toggle-group aria-label="Text style" multiple [(value)]="styles">
 *   <button cckToggle value="bold">Bold</button>
 *   <button cckToggle value="italic">Italic</button>
 * </cck-toggle-group>
 * @cckPart root
 * @cckSlot default - The `button[cckToggle]` elements. When not set, the group is empty.
 */
@Component({
  selector: 'cck-toggle-group',
  exportAs: 'cckToggleGroup',
  encapsulation: ViewEncapsulation.None,
  // The group is the field's control: a control inside it leaves the field alone.
  providers: [{ provide: CCK_CONTROL_GROUP, useValue: true }],
  host: {
    ngNoCva: '',
    '[class]': '_parts().root.class',
    '[attr.role]': '_parts().root.role',
    '[attr.id]': '_parts().root.id ?? null',
    '[attr.aria-label]': '_parts().root["aria-label"] ?? null',
    '[attr.aria-labelledby]': '_parts().root["aria-labelledby"] ?? null',
    '[attr.aria-describedby]': '_parts().root["aria-describedby"] ?? null',
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.value]': 'null',
    '[attr.multiple]': 'null',
    '[attr.disallowempty]': 'null',
    '[attr.disabled]': 'null',
    '[attr.required]': 'null',
    '[attr.touched]': 'null',
    '[attr.submitted]': 'null',
    '[attr.orientation]': 'null',
    '[attr.loop]': 'null',
    '[attr.aria-invalid]': '_parts().root["aria-invalid"] ?? null',
    '[attr.aria-required]': '_parts().root["aria-required"] ?? null',
    '[attr.aria-disabled]': '_parts().root["aria-disabled"] ?? null',
    '[attr.aria-orientation]': '_parts().root["aria-orientation"] ?? null',
    '[attr.data-orientation]': '_parts().root["data-orientation"]',
    '[attr.data-multiple]': '_parts().root["data-multiple"] ?? null',
    '[attr.data-disabled]': '_parts().root["data-disabled"] ?? null',
    '[attr.data-required]': '_parts().root["data-required"] ?? null',
    '[attr.data-invalid]': '_parts().root["data-invalid"] ?? null',
    '(keydown)': 'onKeyDown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <ng-content />
    @for (entry of hiddenEntries(); track $index) {
      <input
        type="text"
        tabindex="-1"
        aria-hidden="true"
        autocomplete="off"
        [attr.style]="hiddenStyle"
        [attr.name]="_parts().formInput.name"
        [attr.form]="form() ?? null"
        [attr.required]="_parts().formInput.required ? '' : null"
        [attr.disabled]="_parts().formInput.disabled ? '' : null"
        [attr.value]="entry"
        (invalid)="onInvalid($event)"
      />
    }
  `,
})
export class CckToggleGroup<V extends string | readonly string[] = string | readonly string[]>
  extends CckControlGroupBase
  implements FormValueControl<V | null>
{
  private readonly config = injectComponentConfig(
    'toggleGroup',
    CCK_TOGGLE_GROUP_CONFIG,
    { disallowEmpty: false },
    () => ({ disallowEmpty: this.disallowEmpty() }),
  );

  /**
   * The `value` of the pressed Toggle, or `null` while none is pressed. With `multiple`, the `value` of every pressed Toggle, in the order they were pressed; none is `[]`.
   * @remarks A value that matches no Toggle is kept, and no Toggle is pressed. Without `multiple`, `''` also means none. A value of the wrong shape presses nothing, is never rewritten and logs one error in development. A wrong shape is a list without `multiple`, or a text with it. Changing the value from code never emits `valueChangeDetails`.
   * @cckSemantic toggle-group.value
   * @defaultValue null
   */
  readonly value = model<V | null>(null);

  /**
   * Emits after the user presses or releases a Toggle, and after a form reset that changes the value. It sends the new `value`, the `reason` and the `event`.
   * @remarks The user can press a Toggle with a click, Space or Enter. It never emits when the parent or a forms library changes the value, and nothing is emitted for a press that changes nothing.
   * @example
   * <cck-toggle-group aria-label="Text style" (valueChangeDetails)="onChange($event)">
   *   <button cckToggle value="bold">Bold</button>
   * </cck-toggle-group>
   * <!-- In the class: onChange(details: ToggleGroupChangeDetails) { console.log(details.value, details.reason); } -->
   * @cckSemantic toggle-group.valueChange
   */
  readonly valueChangeDetails = output<ToggleGroupChangeDetails<V>>();

  /**
   * Whether several Toggles can be pressed. The value is then a list, and the group is a `group` instead of a `radiogroup`.
   * @remarks Changing it at run time does not convert the value.
   * @cckSemantic toggle-group.multiple
   * @defaultValue false
   */
  readonly multiple = input(false, { transform: booleanAttribute });

  /**
   * Whether a press by the user may not leave the group with nothing pressed: `true` keeps the last pressed Toggle pressed.
   * @remarks It guards presses of the user only; it presses nothing by itself. When not set, the nearest `CCK_TOGGLE_GROUP_CONFIG` provider, then the `toggleGroup` key of `provideCckConfig()`, decides.
   * @cckSemantic toggle-group.disallowEmpty
   * @defaultValue false
   */
  readonly disallowEmpty = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * Which arrow keys move between the Toggles: Left and Right while `horizontal`, Up and Down while `vertical`.
   * @remarks A single group also sets `aria-orientation`; the attribute `data-orientation` is on both roles.
   * @cckSemantic toggle-group.orientation
   * @defaultValue 'horizontal'
   */
  readonly orientation = input<ToggleGroupOrientation>('horizontal');

  /**
   * Whether the arrow keys go from the last Toggle to the first, and from the first to the last.
   * @remarks It is not part of the config.
   * @cckSemantic toggle-group.loop
   * @defaultValue true
   */
  readonly loop = input(true, { transform: booleanAttribute });

  /**
   * Whether the user cannot use any Toggle of the group. A disabled form field or `fieldset` also disables it.
   * @cckSemantic toggle-group.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The `name` that `FormData` sends with each pressed value. Without a name, no hidden input is made. Signal Forms writes its field name into this input.
   * @remarks The host does not get the attribute.
   * @cckSemantic toggle-group.name
   * @cckDefaultDiffers Signal Forms types this input as a string, so it is the empty string when not set.
   * @defaultValue ''
   */
  readonly name = input('');

  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the group is outside its form. When not set, the form around the group owns them.
   * @cckSemantic toggle-group.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * Whether one Toggle must be pressed before the form can submit. While required and empty, one empty hidden input blocks the submit, and the focus moves to the tab stop.
   * @cckSemantic toggle-group.required
   * @defaultValue false
   */
  readonly required = input(false, { transform: booleanAttribute });

  /**
   * Whether the user has left the group. Signal Forms sets this member. When not set, the group becomes touched after the focus left it once.
   * @remarks A required group with no value shows `data-invalid` (and `aria-invalid` on a `radiogroup`) only once it is touched. A submit of its form shows it too, and a form reset clears that.
   * @cckSemantic toggle-group.touched
   * @cckGroup forms
   * @defaultValue false
   */
  readonly touched = input(false, { transform: booleanAttribute });

  /**
   * Whether the user tried to submit the form that holds the group. When not set, a `submit` event of the form sets it, a blocked submit too, and a form reset clears it.
   * @remarks A value you give always wins, `false` too. With controlled form state, set it to `false` on your own reset.
   * @cckSemantic toggle-group.submitted
   * @defaultValue false
   */
  readonly submitted = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * Emits when the focus leaves the group. Signal Forms listens to it to mark the field as touched.
   * @remarks It does not emit when the focus moves between the Toggles.
   * @cckGroup forms
   * @cckSemantic none
   * @cckParity Signal Forms bind this output.
   */
  readonly touch = output();

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(toggleGroupAnatomy);

  private readonly toggles = domOrderedList<CckToggleGroupRegistration>((toggle) => toggle.element);
  private readonly touchedState = linkedSignal(() => this.touched());
  /** Set when the owner form was submitted, or a hidden input blocked its submit; a form reset, or `touched` off, clears it. */
  private readonly submittedState = linkedSignal<boolean, boolean>({
    source: this.touched,
    computation: (touched, previous) => touched && (previous?.value ?? false),
  });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Validators of the directives and the reset events of the bound control; run after every render. */
  private readonly watchControl = watchBoundControl(() => {
    this.clearState();
  });
  private readonly field = inject(CckFormField, { optional: true });
  private readonly control = inject(CCK_FIELD_ZONE, { optional: true }) ? undefined : this.field?._register(() => null);
  private readonly fieldContext = computed<FormFieldControlContext | undefined>(() => {
    const field = this.field;
    return field
      ? {
          ids: this.control?.primary ? field._ids() : undefined,
          state: field._fieldInput(),
          hasLabel: field._hasLabel(),
        }
      : undefined;
  });
  /** A disabling `fieldset` disables every Toggle, so it disables the group. */
  private readonly fieldsetDisabled = computed(() => {
    const toggles = this.toggles.items();
    return toggles.length > 0 && toggles.every((toggle) => toggle.fieldsetDisabled());
  });
  private readonly mounted = signal(false);
  private mountValue: V | null = null;
  private lastReset: Event | undefined;
  private shapeLogged = false;

  private readonly state = computed<ToggleGroupState>(() => ({
    value: this.value(),
    multiple: this.multiple(),
    disallowEmpty: this.config().disallowEmpty,
    items: this.toggles
      .items()
      .map((toggle): ToggleGroupItem => ({ value: toggle.value(), disabled: toggle.disabled() })),
    orientation: this.orientation(),
    loop: this.loop(),
    name: this.name() || undefined,
    disabled: this.disabled() || this.fieldsetDisabled(),
    required: this.required(),
    touched: this.touchedState(),
    submitted: this.submitted() ?? this.submittedState(),
    mounted: this.mounted(),
    id: this.id(),
    ariaLabel: this.ariaLabel(),
    ariaLabelledBy: this.ariaLabelledBy(),
    ariaDescribedBy: this.ariaDescribedBy(),
  }));

  /** The root props, what the group gives each Toggle, the hidden inputs and the report for the field. @internal */
  readonly _parts: Signal<ToggleGroupParts> = computed(() =>
    getToggleGroupProps(
      this.state(),
      (event) => {
        this.send(event);
      },
      this.fieldContext(),
    ),
  );

  protected readonly hiddenEntries = computed(() => hiddenInputEntries(this._parts().formInput, true));
  protected readonly hiddenStyle = visuallyHiddenStyleText;

  constructor() {
    super();
    this.control?.report(computed(() => this._parts().control));
    afterEveryRender({
      read: () => {
        this.watchControl();
      },
    });
    afterNextRender(() => {
      this.mountValue = untracked(this.value);
      this.mounted.set(true);
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      if (!untracked(this._parts).named) console.warn(TOGGLE_GROUP_NAME_WARNING);
    });
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      effect(() => {
        if (this.shapeLogged || isToggleGroupValueShapeValid(this.state())) return;
        this.shapeLogged = true;
        console.error(
          this.multiple()
            ? 'CocoKits: a Toggle group with multiple needs a list as its value, so no Toggle is pressed. Give it an array of texts.'
            : 'CocoKits: a Toggle group without multiple needs a text or null as its value, so no Toggle is pressed. Add multiple to use a list.',
        );
      });
    }
  }

  /**
   * Registers a Toggle.
   *
   * @param toggle - The Toggle.
   * @returns The function that unregisters it.
   * @internal
   */
  _register(toggle: CckToggleGroupRegistration): () => void {
    return this.toggles.add(toggle);
  }

  /**
   * What the group gives one Toggle: its pressed state, disabled state, role and tab stop.
   *
   * @param item - The Toggle's value and own disabled state.
   * @returns The facts for `getToggleProps`.
   * @internal
   */
  _factsFor(item: ToggleGroupItem): ToggleGroupToggleFacts {
    return this._parts().toggle(item);
  }

  /**
   * A Toggle was pressed by the user: sets the value and emits once, unless the press changes nothing.
   *
   * @param value - The Toggle's value.
   * @param event - The click event.
   * @internal
   */
  _userPressed(value: string, event: Event): void {
    const transition = transitionToggleGroup(this.state(), { type: 'TOGGLE.PRESS', value, event });
    if (!('value' in transition)) return;
    const next = transition.value as V | null;
    this.value.set(next);
    this.valueChangeDetails.emit({ value: next, reason: 'user', event });
  }

  /**
   * The owner form was reset: restores the value the group had at mount and emits once when it changes. Every
   * Toggle reports the same reset, so the event is remembered.
   *
   * @param event - The `reset` event.
   * @internal
   */
  _formReset(event: Event): void {
    if (this.lastReset === event) return;
    this.lastReset = event;
    this.clearState();
    // No value reads as the empty value of the current mode: `multiple` can change after mount.
    const empty = (this.multiple() ? [] : null) as V | null;
    const start = this.mountValue ?? empty;
    if (isSameToggleGroupValue(this.value() ?? empty, start)) return;
    this.value.set(start);
    this.valueChangeDetails.emit({ value: start, reason: 'form-reset', event });
  }

  /**
   * A Toggle heard a submit of the owner form, or blocked one: the invalid state shows. A `novalidate` form blocks nothing.
   *
   * @internal
   */
  _submitAttempted(): void {
    this.submittedState.set(true);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    const current = this.toggles
      .items()
      .find((toggle) => toggle.element === event.target)
      ?.value();
    this._parts().root.onKeyDown(event, current);
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.contains(next)) return;
    this.touchedState.set(true);
    this.touch.emit();
  }

  /** The hidden input blocked a submit of the owner form: the invalid state shows and the focus moves to the tab stop. */
  protected onInvalid(event: Event): void {
    handleHiddenInputInvalid(event, () => {
      this.tabStopElement()?.focus();
    });
    this._submitAttempted();
  }

  /**
   * Clears the touched and submitted state that the group keeps itself. Signal Forms calls it when the field resets.
   * @example
   * // group = viewChild.required(<your group class>)
   * this.group().reset();
   * @cckSemantic none
   * @cckParity Part of the `FormUiControl` contract.
   */
  reset(): void {
    this.clearState();
  }

  private clearState(): void {
    this.touchedState.set(false);
    this.submittedState.set(false);
    // A submit that a Toggle heard and has not reported yet would set the state again.
    for (const toggle of untracked(this.toggles.items)) toggle.clearSubmitted();
  }

  private send(event: ToggleGroupEvent): void {
    const { focus } = transitionToggleGroup(this.state(), event);
    if (focus !== undefined) this.elementOf(focus)?.focus();
  }

  private elementOf(value: string): HTMLElement | undefined {
    return this.toggles.items().find((toggle) => toggle.value() === value)?.element;
  }

  private tabStopElement(): HTMLElement | undefined {
    const parts = this._parts();
    return this.toggles
      .items()
      .find((toggle) => parts.toggle({ value: toggle.value(), disabled: toggle.disabled() }).tabIndex === 0)?.element;
  }
}
