import {
  DestroyRef,
  Directive,
  ElementRef,
  ViewContainerRef,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import {
  CckDirection,
  CckOverlayLayer,
  CckPortal,
  IdGenerator,
  bindAttrs,
  injectFormParticipation,
  injectZoneBoundary,
  themeAttrs,
} from '@cocokits/angular-core';
import {
  CckFormControlBase,
  handleHiddenInputInvalid,
  hiddenInputEntries,
  type FormControlParts,
} from '@cocokits/angular/form-control';
import { trackLabelActivation, type LabelActivation } from '@cocokits/cdk/form-control';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import {
  autocompleteAnatomy,
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteParts,
} from '@cocokits/machines/autocomplete';
import type { CckAutocomplete } from './autocomplete';
import { createAutocompleteOverlay } from './autocomplete-overlay';
import { autocompleteTextOf, createAutocompleteStateSignals, createOpenState } from './autocomplete-state';
import { createChoiceHold, tellChoice } from './autocomplete-choice';
import { attachHost, hostedParts, hostedTheme, hostedZone, injectHost } from './autocomplete-host';
import {
  keepOptionsInSync,
  keepTextTold,
  linkPanel,
  revealHighlighted,
  takeAutofill,
  warnWithoutName,
} from './autocomplete-sync';
import type { AutocompleteLink, CckAutocompleteItem } from './autocomplete-types';

/**
 * The text input of an Autocomplete. It holds the value and the text, opens the list of the linked
 * `cck-autocomplete` panel and filters its options while the user types. Put it on a native `input`.
 *
 * The value and the text are models. Use `[(value)]` to read and change the value, `[value]` to only set it, or no
 * binding. `[(inputValue)]` reads and changes the text; the text follows the label of the value when the value
 * changes from outside. `undefined` means the value is not bound, and `null` means nothing is selected.
 *
 * The input works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and
 * `ngModel`. The visible input has no `name`. With a `name`, hidden native inputs next to the panel carry the
 * value, so `FormData`, `required`, `form` and reset work.
 *
 * Inside a `cck-form-field`, the input is the control of the field, and the list lines up with the box of the
 * field. Name the input with the label of the field, `aria-label` or `aria-labelledby`. The focus stays in the
 * input while the list is open. The highlighted option is the `aria-activedescendant`.
 *
 * @example
 * <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="dish" />
 * <cck-autocomplete #auto="cckAutocomplete">
 *   <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
 * </cck-autocomplete>
 * @typeParam V - The type of the value. It comes from the `value` binding. The default is `string`.
 * @cckPart input
 */
@Directive({
  selector: 'input[cckAutocomplete]',
  exportAs: 'cckAutocompleteTrigger',
  providers: [CckPortal, CckOverlayLayer, hostedZone],
  host: {
    '[attr.id]': 'id() ?? ap().input.id',
    '[value]': 'text()',
    '[attr.type]': '"text"',
    '[attr.role]': 'ap().input.role',
    '[attr.aria-autocomplete]': 'ap().input["aria-autocomplete"]',
    '[attr.aria-haspopup]': 'ap().input["aria-haspopup"]',
    '[attr.aria-expanded]': 'ap().input["aria-expanded"]',
    '[attr.aria-controls]': 'ap().input["aria-controls"]',
    '[attr.aria-activedescendant]': 'ap().input["aria-activedescendant"]',
    '[attr.aria-labelledby]': 'ap().input["aria-labelledby"]',
    '[attr.aria-label]': 'ap().input["aria-label"]',
    '[attr.aria-required]': 'ap().input["aria-required"]',
    '[attr.aria-invalid]': 'ap().input["aria-invalid"]',
    '[attr.aria-describedby]': 'ap().input["aria-describedby"]',
    '[attr.disabled]': 'ap().input.disabled ? "" : null',
    '[attr.readonly]': 'ap().input.readOnly ? "" : null',
    '[attr.autocomplete]': 'ap().input.autocomplete',
    '[attr.data-state]': 'ap().input["data-state"]',
    '[attr.data-multiple]': 'ap().input["data-multiple"]',
    '[attr.form]': 'form() ?? null',
    '[attr.cckautocomplete]': 'null',
    // The visible input has no `name` and no native `required`: the hidden inputs carry both.
    '[attr.name]': 'null',
    '[attr.required]': 'null',
    '[attr.itemtostringvalue]': 'null',
    '(input)': 'ap().input.onInput($event)',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeyDown($event)',
    '(focus)': 'focused.set(true)',
    '(blur)': 'onInputBlur($event)',
  },
})
export class CckAutocompleteTrigger<V = string>
  extends CckFormControlBase
  implements FormValueControl<V | null | undefined>
{
  /**
   * The panel this input opens: the template reference of the `cck-autocomplete` that holds the options. It is typed
   * by one item of the value; a value of texts, such as `'Apple' | 'Banana'`, also takes a panel of `string`.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly cckAutocomplete = input.required<
    CckAutocomplete<CckAutocompleteItem<V>> | CckAutocomplete<CckAutocompleteItem<V> extends string ? string : never>
  >();

  /**
   * The value. A single Autocomplete holds one value, or `null` for nothing. One with `multiple` holds a list.
   *
   * By default, the value can also be a text the user typed. Set `requireSelection` to take options only.
   *
   * When not set, nothing is selected.
   *
   * @remarks Changing the value from code moves the text to the label of the new value. The input `requireSelection` is on the panel, the `cck-autocomplete` tag. A typed text is a `string`, also when the options hold objects. Give the signal a type with `string` then.
   * @example
   * <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="dish" />
   * <!-- In the class: readonly dish = signal<Dish | string | null>(null); -->
   * @cckSemantic autocomplete.value
   */
  readonly value = model<V | null | undefined>(undefined);

  /**
   * The text of the input. It follows the label of the value, and it holds the text the user typed. Bind it to filter on a server.
   * @example
   * <input [cckAutocomplete]="auto" aria-label="City" [(inputValue)]="query" />
   * @cckSemantic autocomplete.inputValue
   * @defaultValue The text of the value
   */
  readonly inputValue = model('');

  /**
   * A function that turns a value into the text that a hidden form input sends. When not set, the value is turned into text with `String`. A typed text is sent as it is.
   * @cckSemantic autocomplete.itemToStringValue
   * @defaultValue String
   */
  readonly itemToStringValue = input<(value: CckAutocompleteItem<V>) => string>((value) => String(value));

  /**
   * The `id` of the input. When not set, an id is made for you, or the form field gives it.
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The `id` of the form that the hidden inputs belong to. Use it when the input is outside its form. When not set, the form around the input owns the inputs.
   * @cckSemantic autocomplete.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The native `autocomplete` value of the hidden form inputs. The browser autofill uses it. When not set, the value is `'off'`.
   * @cckSemantic autocomplete.autocomplete
   * @defaultValue 'off'
   */
  readonly autocomplete = input<string | undefined>(undefined);

  /**
   * The accessible name of the input. When not set, name it with `aria-labelledby` or with the label of a form field.
   * @cckSemantic autocomplete.input.aria-label
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the input. When not set, no element names the input through this input.
   * @cckSemantic autocomplete.input.aria-labelledby
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /** The element of the input. @internal */
  protected readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  /** The theme attributes of every part; the input's are applied to the host. @internal */
  readonly _theme = themeAttrs(autocompleteAnatomy);

  protected readonly participation = injectFormParticipation({
    getValue: () => this.text(),
    onReset: (event) => {
      this.onNativeReset(event);
    },
  });

  private readonly host = injectHost();
  private readonly portal = inject(CckPortal);
  private readonly layer = inject(CckOverlayLayer);
  private readonly stateId = inject(IdGenerator).getId(autocompleteAnatomy.classes.root);

  private readonly mounted = signal(false);
  private readonly hold = createChoiceHold();
  private readonly placement = signal<{ side: OverlaySide; align: OverlayAlign } | null>(null);
  private readonly revealTick = signal(0);
  private readonly query = signal('');
  private readonly typed = signal<readonly string[]>([]);
  private readonly validationMessage = signal('');
  private readonly blockedSubmit = linkedSignal<unknown, boolean>({
    source: () => this.value(),
    computation: () => false,
  });

  /** Whether the input reacts to the user: not disabled and not read-only, by itself or by its field. */
  private readonly interactive = computed(() => {
    const field = this.fieldContext()?.state;
    const facts = this.facts();
    return ![facts.disabled, facts.readOnly, field?.disabled, field?.readOnly].some(Boolean);
  });
  private readonly isOpen = createOpenState(this.interactive);

  /** The text of the input: the text of the value until the user, or an outside change of the text, moves it. */
  protected readonly text = linkedSignal<{ value: unknown; text: string }, string>({
    source: () => ({ value: this.host ? null : this.value(), text: this.host?.text() ?? this.inputValue() }),
    computation: (source, previous) => {
      if (!previous) return source.text === '' ? this.valueText(source.value) : source.text;
      if (source.text !== previous.source.text) return source.text;
      return source.value === previous.source.value ? previous.value : this.valueText(source.value);
    },
  });

  private readonly highlighted = linkedSignal<boolean, string | undefined>({
    source: this.isOpen,
    computation: (open, previous) => (open ? previous?.value : undefined),
  });

  private readonly model = createAutocompleteStateSignals({
    panel: this.cckAutocomplete,
    facts: this.facts,
    fieldContext: this.fieldContext,
    id: this.stateId,
    isOpen: this.isOpen,
    mounted: this.mounted,
    highlighted: this.highlighted,
    value: this.value,
    text: this.text,
    query: this.query,
    typed: this.typed,
    host: this.host,
    itemToStringValue: this.itemToStringValue,
    ariaLabel: this.ariaLabel,
    ariaLabelledBy: this.ariaLabelledBy,
    placement: this.placement,
    blockedSubmit: this.blockedSubmit,
    send: (event) => void this.send(event),
  });
  private readonly state = this.model.state;

  /** The props of every part. @internal */
  readonly _parts: Signal<AutocompleteParts<unknown>> = this.model.parts;
  protected readonly ap = computed(() => hostedParts(this._parts(), this.host));

  protected readonly parts = computed<FormControlParts>(() => {
    const input = this.ap().input;
    return {
      root: {
        class: input.class,
        'data-disabled': input['data-disabled'],
        'data-readonly': input['data-readonly'],
        'data-required': input['data-required'],
        'data-invalid': input['data-invalid'],
      },
      control: this.ap().control,
    };
  });

  /**
   * Whether the list is open.
   * @example
   * // trigger = viewChild.required(CckAutocompleteTrigger)
   * if (this.trigger().panelOpen()) this.trigger().closePanel();
   * @cckSemantic none
   * @cckParity The methods own the open state; there is no open input.
   */
  readonly panelOpen: Signal<boolean> = this.isOpen;

  private readonly overlay = createAutocompleteOverlay({
    isOpen: this.isOpen,
    mounted: this.mounted,
    setMounted: (mounted) => {
      this.mounted.set(mounted);
    },
    input: this.element,
    listbox: computed(() => this.cckAutocomplete()._listbox()),
    content: computed(() => this.cckAutocomplete()._contentElement()),
    fieldAnchor: this.host?.anchor ?? this.fieldAnchor,
    side: computed(() => this.cckAutocomplete().side()),
    align: computed(() => this.cckAutocomplete().align()),
    setPlacement: (placement) => {
      this.placement.set(placement);
    },
    send: (event) => this.send(event),
    portal: this.portal,
    zone: injectZoneBoundary(),
    direction: inject(CckDirection),
    layer: this.layer,
    parentLayer: inject(CckOverlayLayer, { optional: true, skipSelf: true }),
  });

  private labelActivation: LabelActivation | undefined;
  private mountValue: V | null | undefined;
  private mountText = '';

  constructor() {
    super();
    this.portal.useContainer(inject(ViewContainerRef));
    bindAttrs(this.element, () => hostedTheme(this._theme().input, this.host));

    const link: AutocompleteLink = {
      parts: this._parts,
      formInputs: computed(() => hiddenInputEntries(this._parts().formInput, this.cckAutocomplete().multiple())),
      form: this.form,
      autocomplete: this.autocomplete,
      blockedSubmit: this.blockedSubmit,
      validationMessage: this.validationMessage,
      placement: this.placement,
      onInvalid: (event) => {
        this.validationMessage.set(
          handleHiddenInputInvalid(event, () => {
            this.element.focus();
          }),
        );
        this.blockedSubmit.set(true);
      },
      onAutofill: (event, current) => {
        this.autofill(event, current);
      },
    };
    // The panel and the input find each other through the `[cckAutocomplete]` binding.
    linkPanel(this.cckAutocomplete, link);
    attachHost(this.host, { hasHighlight: () => this.isOpen() && this.highlighted() !== undefined });
    keepTextTold(this.text, this.inputValue);
    inject(DestroyRef).onDestroy(() => {
      this.overlay.destroy();
      this.labelActivation?.destroy();
    });
    afterNextRender(() => {
      this.mountValue = this.value();
      this.mountText = this.text();
      this.labelActivation = trackLabelActivation(this.element);
    });
    if (!this.host) warnWithoutName(this.element);
    revealHighlighted(
      this.revealTick,
      this.placement,
      this.highlighted,
      computed(() => this.cckAutocomplete()._options()),
    );
    keepOptionsInSync(this.cckAutocomplete, this.mounted);
  }

  /**
   * Opens the list. A disabled or read-only input never opens it.
   * @example
   * // trigger = viewChild.required(CckAutocompleteTrigger)
   * this.trigger().openPanel();
   * @cckSemantic none
   * @cckParity The methods own the open state; there is no open input.
   */
  openPanel(): void {
    this.send({ type: 'INPUT.PRESS', event: new Event('click') });
  }

  /**
   * Closes the list. It counts as a close with Escape: the text stays, or empties with `multiple`. With `requireSelection` a typed text that is not the text of the value sets a single value to `null`.
   * @example
   * // trigger = viewChild.required(CckAutocompleteTrigger)
   * this.trigger().closePanel();
   * @cckSemantic none
   * @cckParity The methods own the open state; there is no open input.
   */
  closePanel(): void {
    this.send({ type: 'LIST.DISMISS', reason: 'escape', event: null });
  }

  /** The native element of the input, which takes the focus. */
  protected controlElement(): HTMLElement {
    return this.element;
  }

  protected restoreMount(): void {
    if (this.host) {
      this.closePanel();
      return;
    }
    this.typed.set([]);
    // Kept in `mountValue`, so the next reset finds the same empty list and changes nothing.
    if ((this.value() ?? null) !== (this.mountValue ?? null))
      this.value.set((this.mountValue ??= (this.cckAutocomplete().multiple() ? [] : null) as V | null));
    this.inputValue.set(this.mountText);
    this.element.value = this.mountText;
  }

  protected override clearSubmitted(): void {
    super.clearSubmitted();
    this.blockedSubmit.set(false);
  }

  /** A typed text that is no option is not in the value, so a reset puts the text of the value back. */
  protected override showValueAgain(): void {
    if (this.host) return;
    this.text.set(this.valueText(this.value()));
    this.element.value = this.text();
  }

  protected onClick(event: MouseEvent): void {
    // A click on the label of a field forwards a click to the input: it takes the focus and does not open.
    if (this.labelActivation?.consume()) {
      this.element.focus();
      return;
    }
    this.ap().input.onClick(event);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    // The dismiss layer answers Escape while the list is open, so that one intent reaches the layers below.
    if (event.key === 'Escape' && this.isOpen() && this.overlay.hasDismissLayer()) return;
    this.ap().input.onKeyDown(event);
    // Enter can submit the form before the next render: the hidden input must hold the new value by then.
    if (event.key === 'Enter') this.cckAutocomplete()._writeHiddenInputs();
  }

  protected onInputBlur(event: FocusEvent): void {
    // A `fieldset` took the focus: no choice and no report. A press outside that is being decided closes nothing here.
    if (this.element.matches(':disabled')) this.isOpen.set(false);
    else if (!this.overlay.focusOutHeld()) this.ap().input.onBlur(event);
    this.onBlur();
  }

  private valueText(value: unknown): string {
    return autocompleteTextOf(this.cckAutocomplete(), value, this.typed());
  }

  /** Applies an event. It tells the value, a text that differs and the chosen option before the open state. */
  private send(event: AutocompleteEvent): boolean {
    if (this.hold.skips(event)) return true;
    const state = untracked(this.state);
    const next = transitionAutocomplete(state, event);
    if (!next) return false;
    const panel = untracked(this.cckAutocomplete);
    const options = untracked(panel._options);
    if (next.typed) this.typed.set(next.typed);
    this.hold.run(next.open?.open === false, () => {
      if (next.value !== undefined) {
        this.dirtyState.set(true);
        this.value.set(next.value as V | null);
        // A text that the value does not have stays: the text follows only a value from outside.
        if (next.inputValue !== undefined && !this.host) this.text.set(next.inputValue);
      }
      if (next.inputValue !== undefined) this.inputValue.set(next.inputValue);
      if (next.valueReason === 'option' || next.open?.reason === 'select')
        tellChoice(this.host, panel, options, event, state.highlighted);
    });
    // The next key can come before the next render: the element must hold the new text by then.
    if (next.inputValue !== undefined && event.type !== 'INPUT.CHANGE') this.element.value = this.text();
    if (next.highlight !== undefined) this.highlighted.set(next.highlight ?? undefined);
    if (next.open) this.setOpen(next.open.open);
    if (next.query !== undefined) this.query.set(next.query);
    if (next.reveal) this.revealTick.update((tick) => tick + 1);
    if (next.focus) this.element.focus();
    return true;
  }

  private setOpen(open: boolean): void {
    if (this.isOpen() === open) return;
    this.isOpen.set(open);
    if (open && this.isOpen()) this.overlay.startDismissLayer();
    else this.overlay.stopDismissLayer();
    const panel = untracked(this.cckAutocomplete);
    (open ? panel.opened : panel.closed).emit();
  }

  /** The browser wrote into a hidden input (autofill): a single Autocomplete chooses the option that matches, any other write is undone. */
  private autofill(event: Event, current: string): void {
    const panel = untracked(this.cckAutocomplete);
    const options = panel.multiple() || !untracked(this.interactive) ? [] : untracked(panel._options);
    const match = takeAutofill(options, event.target as HTMLInputElement, current, untracked(this.itemToStringValue));
    if (!match) return;
    this.value.set(match.value() as V);
    this.dirtyState.set(true);
  }
}
