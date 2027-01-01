import {
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  forwardRef,
  inject,
  input,
  output,
  signal,
  viewChild,
  viewChildren,
  afterRenderEffect,
  type ElementRef,
  type Signal,
  type TemplateRef,
} from '@angular/core';
import { injectComponentConfig, themeAttrs } from '@cocokits/angular-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import {
  DEFAULT_AUTOCOMPLETE_LABELS,
  autocompleteAnatomy,
  createAutocompleteState,
  getAutocompleteProps,
  type AutocompleteLabels,
  type AutocompleteOptionConfig,
  type AutocompleteParts,
} from '@cocokits/machines/autocomplete';
import { visuallyHiddenStyleText } from '@cocokits/utils';
import { CCK_AUTOCOMPLETE_CONTENT_HOST, CckAutocompleteContent } from './autocomplete-content';
import {
  CCK_AUTOCOMPLETE_CONFIG,
  type AutocompleteLink,
  type AutocompleteOptionRegistration,
  type AutocompleteConfigState,
  type CckAutocompleteItem,
  type CckAutocompleteOptionRef,
} from './autocomplete-types';

/** The built-in config of an Autocomplete. */
const AUTOCOMPLETE_DEFAULTS: AutocompleteConfigState = {
  requireSelection: false,
  autoActiveFirstOption: false,
  labels: DEFAULT_AUTOCOMPLETE_LABELS,
};

/** The props before an input directive is linked: nothing renders from them. */
let unlinked: AutocompleteParts<unknown> | undefined;
function unlinkedParts(): AutocompleteParts<unknown> {
  unlinked ??= getAutocompleteProps(createAutocompleteState({ id: 'cck-autocomplete', open: false, items: [] }), () => {
    // No input is linked yet: nothing can send an event.
  });
  return unlinked;
}

/**
 * What `optionSelected` sends: the panel and the option the user chose.
 *
 * @typeParam V - The type of the value of one option. It comes from `displayWith`, `compareWith` or `optionConfig`. The default is `string`.
 */
export interface CckAutocompleteSelectedEvent<V = string> {
  /**
   * The Autocomplete panel the option belongs to.
   */
  readonly source: CckAutocomplete<V>;
  /**
   * The option the user chose.
   */
  readonly option: CckAutocompleteOptionRef<CckAutocompleteItem<V>>;
}

/**
 * The panel of an Autocomplete: the list of options that opens under an `input[cckAutocomplete]`. You write the
 * options inside it; the input stays where you wrote it. The panel is not a part: it renders no box of its own, and its
 * options appear in the overlay layer.
 *
 * Link the two with a template reference: `<input [cckAutocomplete]="auto" />` and
 * `<cck-autocomplete #auto="cckAutocomplete">`. One panel belongs to one input.
 *
 * The text the user types filters the options whose text contains it, without regard to case. Switch the filter off
 * with `[filter]="false"` when you filter yourself, for example on a server.
 *
 * With `multiple` the value is a list. Choosing an option adds it or removes it, the text empties and the list stays
 * open.
 *
 * A text the user typed is a value too, and it stays in the input. Set `requireSelection` to take options only.
 *
 * @remarks The panel renders nothing but the hidden inputs a form needs, so its host stays `hidden`. The option
 * indicator draws the icon your theme names in `components.autocomplete.icons.optionIndicator`, else `check`.
 * @example
 * <input [cckAutocomplete]="auto" aria-label="Dish" [(value)]="dish" />
 * <button [cckAutocompleteClearFor]="auto"></button>
 * <cck-autocomplete #auto="cckAutocomplete">
 *   <cck-autocomplete-option-group label="Desserts">
 *     <cck-autocomplete-option value="Cake">
 *       <cck-autocomplete-option-leading><cck-svg-icon iconName="heart" /></cck-autocomplete-option-leading>
 *       Cake
 *       <cck-autocomplete-option-description>Sweet</cck-autocomplete-option-description>
 *     </cck-autocomplete-option>
 *   </cck-autocomplete-option-group>
 *   <cck-autocomplete-separator />
 *   <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
 *   <cck-autocomplete-empty>No dish matches.</cck-autocomplete-empty>
 * </cck-autocomplete>
 * @typeParam V - The type of the value of one option. It comes from `displayWith`, `compareWith` or `optionConfig`. The default is `string`.
 * @cckPart root
 * @cckPart content
 * @cckSlot default - The options, the option groups, the separators and the empty message. When not set, the list is empty.
 */
@Component({
  selector: 'cck-autocomplete',
  exportAs: 'cckAutocomplete',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAutocompleteContent],
  providers: [
    // The content directive in the portal template asks for the panel through a token: it cannot import this class.
    { provide: CCK_AUTOCOMPLETE_CONTENT_HOST, useExisting: forwardRef(() => CckAutocomplete) },
  ],
  host: {
    hidden: '',
    '[attr.displaywith]': 'null',
    '[attr.requireselection]': 'null',
    '[attr.multiple]': 'null',
    '[attr.autoactivefirstoption]': 'null',
    '[attr.comparewith]': 'null',
    '[attr.filter]': 'null',
    '[attr.optionconfig]': 'null',
    '[attr.labels]': 'null',
    '[attr.side]': 'null',
    '[attr.align]': 'null',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
  templateUrl: './autocomplete.html',
})
export class CckAutocomplete<V = string> {
  /**
   * A function that turns a value into the text the input shows. Use it when the values are objects. When not set, the text is `String(value)`.
   * @remarks A typed text is its own text. A value you set yourself can be a typed text, for example from a saved form. The function can get that string. When it gives no text for it, the string itself is shown.
   * @remarks The text of a value never comes from the content of an option, so the input shows it while the list is closed.
   * @example
   * <cck-autocomplete #auto="cckAutocomplete" [displayWith]="dishName">...</cck-autocomplete>
   * <!-- In the class: dishName = (dish: Dish) => dish.name; -->
   * @cckSemantic autocomplete.itemToStringLabel
   * @defaultValue String
   */
  readonly displayWith = input<((value: CckAutocompleteItem<V>) => string) | undefined>(undefined);

  /**
   * Whether the value must be one of the options. By default a text that is no option is a value too. When not set, the config decides, then it is `false`.
   * @remarks A text that is no option is a string in the value, and it stays in the input. When the user leaves the input or presses Enter with no option highlighted, the typed text becomes the option with that text. Upper and lower case do not matter. When no option has the text, it stays as typed. With `multiple` it is added to the list.
   * @remarks With `requireSelection`, typing does not change the value. A list that closes with a typed text that names no option sets the value to `null`. The text stays, so you can show an error. With `multiple`, the chosen options stay.
   * @cckSemantic autocomplete.requireSelection
   * @defaultValue false
   */
  readonly requireSelection = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * Whether the user can choose more than one option. The value is then a list. Choosing an option adds it or removes it.
   * @remarks The text empties and the list stays open after each choice. Show the chosen values yourself.
   * @cckSemantic autocomplete.multiple
   * @defaultValue false
   */
  readonly multiple = input(false, { transform: booleanAttribute });

  /**
   * Whether the first enabled option is highlighted after the list opens and after each change of the text. When not set, the config decides, and then it is `false`.
   * @cckSemantic autocomplete.autoHighlight
   * @defaultValue false
   */
  readonly autoActiveFirstOption = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });

  /**
   * A function that tells whether an option value is the selected value. Use it when the option values are objects. When not set, the values are compared with `Object.is`.
   * @cckSemantic autocomplete.isItemEqual
   * @defaultValue Object.is
   */
  readonly compareWith = input<(o1: CckAutocompleteItem<V>, o2: CckAutocompleteItem<V>) => boolean>((a, b) =>
    Object.is(a, b),
  );

  /**
   * Whether typing narrows the options to those whose text contains the text, without regard to case. Switch it off when you filter the options yourself, for example with a search on a server.
   * @cckSemantic autocomplete.filter
   * @defaultValue true
   */
  readonly filter = input(true, { transform: booleanAttribute });

  /**
   * A function that tells, for each option, whether it is disabled. It gets the value and the text of the option. When not set, the config decides.
   * @cckSemantic autocomplete.optionConfig
   */
  readonly optionConfig = input<AutocompleteOptionConfig<CckAutocompleteItem<V>> | undefined>(undefined);

  /**
   * The texts of the Autocomplete. A text you leave out keeps its default: `clear` is `'Clear'`.
   * @cckSemantic autocomplete.labels
   * @defaultValue { clear: 'Clear' }
   */
  readonly labels = input<Partial<AutocompleteLabels> | undefined>(undefined);

  /**
   * The side of the input where the list prefers to open. `left` and `right` are the same in a right-to-left app. The list opens on the other side when there is no room, or below or above when `left` and `right` have none.
   * @cckSemantic autocomplete.content.side
   * @defaultValue 'bottom'
   */
  readonly side = input<OverlaySide>('bottom');

  /**
   * How the list lines up with the edge of the input, or of its form field. It moves the popup, not its text.
   * @cckSemantic autocomplete.content.align
   * @defaultValue 'start'
   */
  readonly align = input<OverlayAlign>('start');

  /**
   * The accessible name of the list. When not set, the list takes the `aria-label` of the input, or the label of the form field.
   * @cckSemantic autocomplete.content.aria-label
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the list. When not set, the list takes the name of the input.
   * @cckSemantic autocomplete.content.aria-labelledby
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * Emits after the user chooses an option. It sends a `CckAutocompleteSelectedEvent` with the panel and the option.
   * @remarks It does not emit when the parent or a forms library changes the value, or when the user types text. With `multiple`, it emits for an option that is removed again, too.
   * @example
   * <cck-autocomplete #auto="cckAutocomplete" (optionSelected)="onPick($event)">...</cck-autocomplete>
   * <!-- In the class: onPick(event: CckAutocompleteSelectedEvent) { console.log(event.option.value()); } -->
   * @cckSemantic autocomplete.optionSelected
   */
  readonly optionSelected = output<CckAutocompleteSelectedEvent<V>>();

  /**
   * Emits after the list opens.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @cckParity The methods and the `panelOpen` signal of the input own the open state; there is no open input.
   */
  readonly opened = output();

  /**
   * Emits after the list closes, also when the input becomes disabled or read-only.
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   * @cckParity The methods and the `panelOpen` signal of the input own the open state; there is no open input.
   */
  readonly closed = output();

  /** The theme attributes of every part. @internal */
  readonly _theme = themeAttrs(autocompleteAnatomy);

  /** The input directive that owns the state, once it is linked. @internal */
  readonly _link = signal<AutocompleteLink | null>(null);
  /** The registered options. @internal */
  readonly _options = signal<readonly AutocompleteOptionRegistration[]>([]);
  /** The element of the content while it is rendered. @internal */
  readonly _contentElement = signal<HTMLElement | null>(null);
  /** How many empty parts are mounted. @internal */
  readonly _empties = signal(0);
  /** Bumped when the text of an option changed: the labels are read from the document, not from a signal. @internal */
  readonly _labelVersion = signal(0);

  /** The config by the precedence rule: the inputs, the providers, the app-wide key, the defaults. @internal */
  readonly _config: Signal<AutocompleteConfigState> = injectComponentConfig(
    'autocomplete',
    CCK_AUTOCOMPLETE_CONFIG,
    AUTOCOMPLETE_DEFAULTS,
    () => ({
      requireSelection: this.requireSelection(),
      autoActiveFirstOption: this.autoActiveFirstOption(),
      labels: this.labels(),
      optionConfig: this.optionConfig(),
    }),
  );

  /** The portal template of the list. @internal */
  readonly _listbox = viewChild<TemplateRef<void>>('listbox');

  /** The props of every part. @internal */
  readonly parts = computed(() => this._link()?.parts() ?? unlinkedParts());

  /** The props of the content part. @internal */
  readonly _contentProps = computed(() => this.parts().content);
  /** The theme attributes of the content part. @internal */
  readonly _contentTheme = computed(() => this._theme().content);

  protected readonly hiddenStyle = visuallyHiddenStyleText;
  private readonly hiddenInputs = viewChildren<ElementRef<HTMLInputElement>>('hidden');

  constructor() {
    // The browser's autofill makes the `value` of a hidden input its own: the attribute no longer shows it.
    afterRenderEffect({
      write: () => {
        this._writeHiddenInputs();
      },
    });
  }

  /**
   * Writes the current value into the hidden inputs.
   * @internal
   */
  _writeHiddenInputs(): void {
    const entries = this._link()?.formInputs() ?? [];
    this.hiddenInputs().forEach((hidden, index) => {
      const entry = entries.at(index);
      if (entry !== undefined && hidden.nativeElement.value !== entry) hidden.nativeElement.value = entry;
    });
  }

  /**
   * Whether `optionConfig` disables an option.
   *
   * @param value - The value of the option.
   * @param label - The text of the option.
   * @returns `true` when the config disables it.
   * @internal
   */
  _isDisabledByConfig(value: unknown, label: string): boolean {
    const config = this._config().optionConfig as
      | ((option: { readonly value: unknown; readonly label: string }) => { readonly disabled?: boolean | undefined })
      | undefined;
    return config?.({ value, label }).disabled === true;
  }

  /**
   * Registers an option; the input reads the registered options in document order.
   * @internal
   */
  _registerOption(option: AutocompleteOptionRegistration): () => void {
    this._options.update((current) => [...current, option]);
    return () => {
      this._options.update((current) => current.filter((candidate) => candidate !== option));
    };
  }
}

/**
 * Finds the panel above a part.
 *
 * @param part - The part's name, for the error message.
 * @returns The panel.
 * @internal
 */
export function injectCckAutocomplete<V>(part: string): CckAutocomplete<V> {
  const root = inject<CckAutocomplete<V>>(CckAutocomplete, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-autocomplete>.`);
  return root;
}
