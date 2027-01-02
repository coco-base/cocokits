import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  output,
  signal,
  untracked,
  type Signal,
} from '@angular/core';
import { injectComponentConfig } from '@cocokits/angular-core';
import { CckCheckbox } from '@cocokits/angular/checkbox';
import {
  CCK_AUTOCOMPLETE_CONFIG,
  CckAutocompleteImports,
  type CckAutocompleteConfig,
} from '@cocokits/angular/autocomplete';
import { CckCheckboxGroup } from '@cocokits/angular/checkbox-group';
import { CckChip } from '@cocokits/angular/chip';
import { CckChipList } from '@cocokits/angular/chip-list';
import { CckFieldError } from '@cocokits/angular/field-error';
import { CckFormField } from '@cocokits/angular/form-field';
import { CckInput } from '@cocokits/angular/input';
import { CckLabel } from '@cocokits/angular/label';
import { CckRadio } from '@cocokits/angular/radio';
import { CckRadioGroup } from '@cocokits/angular/radio-group';
import { CckSelect } from '@cocokits/angular/select';
import { CckSelectOption } from '@cocokits/angular/select';
import { CckTextarea } from '@cocokits/angular/textarea';
import { fieldErrorAnatomy } from '@cocokits/machines/field-error';
import {
  addFieldText,
  getChipOptions,
  getFieldChips,
  getOptionKey,
  isFieldEdited,
  readFieldChips,
  type MessageDialogField,
  type MessageDialogOption,
} from '@cocokits/machines/message-dialog';

const AUTOCOMPLETE_DEFAULTS: CckAutocompleteConfig = { requireSelection: false };

/** The members of every field type, all optional: the template reads the ones its `type` has. */
interface FieldView {
  readonly type: MessageDialogField<unknown>['type'];
  readonly label: string;
  readonly required?: boolean;
  readonly inputType?: string;
  readonly placeholder?: string;
  readonly rows?: number;
  readonly multiple?: boolean;
  readonly options?: readonly MessageDialogOption<unknown>[];
}

/**
 * The field form of a Prompt: one control inside its Form field, with the label and the error. The value is kept by
 * the dialog; this component shows it and reports each change of the user.
 *
 * @internal
 */
@Component({
  selector: 'form[cckMessageDialogField]',
  imports: [
    CckFormField,
    CckLabel,
    CckFieldError,
    CckInput,
    CckTextarea,
    CckSelect,
    CckSelectOption,
    CckRadioGroup,
    CckRadio,
    CckCheckbox,
    CckCheckboxGroup,
    ...CckAutocompleteImports,
    CckChip,
    CckChipList,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <cck-form-field [invalid]="error() !== null" [required]="!!f().required">
      @switch (f().type) {
        @case ('input') {
          <input
            cckInput
            [type]="f().inputType"
            [attr.placeholder]="f().placeholder ?? null"
            [value]="text()"
            (valueChange)="changed.emit($event)"
          />
        }
        @case ('textarea') {
          <textarea
            cckTextarea
            [attr.rows]="f().rows ?? null"
            [attr.placeholder]="f().placeholder ?? null"
            [value]="text()"
            (valueChange)="changed.emit($event)"
          ></textarea>
        }
        @case ('select') {
          <cck-select
            [multiple]="!!f().multiple"
            [placeholder]="f().placeholder ?? ''"
            [value]="selectValue()"
            (valueChange)="changed.emit($event)"
          >
            @for (option of options(); track $index) {
              <cck-select-option [value]="option.value" [disabled]="!!option.disabled">{{
                option.label
              }}</cck-select-option>
            }
          </cck-select>
        }
        @case ('autocomplete') {
          @if (f().multiple) {
            <!--
              One chip per chosen value. Leaving the text box adds no chip: the dialog would grow between the press and
              the release on a button, and the click would be lost. The confirm press takes the text that is still in the
              box. The app-wide config of the Chip list does not change what a Prompt takes.
            -->
            <cck-chip-list
              [addOnBlur]="false"
              [addOnPaste]="false"
              delimiter=""
              [max]="noLimit"
              [cckAutocomplete]="suggestions"
              [placeholder]="f().placeholder ?? ''"
              [value]="chipKeys()"
              (valueChange)="chipsChanged($event)"
              (input)="textEdited()"
              (focusin)="textFocused()"
            >
              @for (chip of chips(); track chip.key) {
                <cck-chip removable>{{ chip.label }}</cck-chip>
              }
            </cck-chip-list>
            <cck-autocomplete
              #suggestions="cckAutocomplete"
              multiple
              [displayWith]="keyLabel"
              [optionConfig]="noOptionConfig"
            >
              @for (option of chipOptions(); track $index) {
                <cck-autocomplete-option [value]="optionKey($index)" [disabled]="!!option.disabled">{{
                  option.label
                }}</cck-autocomplete-option>
              }
            </cck-autocomplete>
          } @else {
            <input
              [cckAutocomplete]="auto"
              [attr.placeholder]="f().placeholder ?? null"
              [value]="value()"
              (valueChange)="changed.emit($event)"
            />
            <cck-autocomplete #auto="cckAutocomplete" [displayWith]="optionLabel">
              @for (option of options(); track $index) {
                <cck-autocomplete-option [value]="option.value" [disabled]="!!option.disabled">{{
                  option.label
                }}</cck-autocomplete-option>
              }
            </cck-autocomplete>
          }
        }
        @case ('radio') {
          <cck-radio-group [value]="radioKey()" (valueChange)="changed.emit(fromKey($event))">
            @for (option of options(); track $index) {
              <cck-radio [submitValue]="'' + $index" [disabled]="!!option.disabled">{{ option.label }}</cck-radio>
            }
          </cck-radio-group>
        }
        @case ('checkbox') {
          <cck-checkbox [checked]="value() === true" (checkedChange)="changed.emit($event)">{{
            f().label
          }}</cck-checkbox>
        }
        @case ('checkbox-group') {
          <cck-checkbox-group [value]="groupKeys()" (valueChange)="changed.emit(fromKeys($event))">
            @for (option of options(); track $index) {
              <cck-checkbox [submitValue]="'' + $index" [disabled]="!!option.disabled">{{ option.label }}</cck-checkbox>
            }
          </cck-checkbox-group>
        }
      }
      @if (f().type !== 'checkbox') {
        <label cckLabel>{{ f().label }}</label>
      }
      @if (error() !== null) {
        <cck-field-error force>{{ error() }}</cck-field-error>
      }
    </cck-form-field>
  `,
})
export class CckMessageDialogField {
  /** The field of the call. */
  readonly field = input.required<MessageDialogField<unknown>>();
  /** The value the field holds. */
  readonly value = input<unknown>();
  /** The error text, or `null` when there is none. */
  readonly error = input<string | null>(null);
  /** Emits the new value after the user changed it. */
  readonly changed = output<unknown>();

  protected readonly f = computed(() => this.field() as FieldView);
  protected readonly options = computed(() => this.f().options ?? []);
  protected readonly text = computed(() => (typeof this.value() === 'string' ? (this.value() as string) : ''));
  protected readonly optionLabel = (value: unknown): string =>
    this.options().find((option) => Object.is(option.value, value))?.label ?? String(value);
  /** The value of a field with several values. */
  private readonly values = computed(() => (Array.isArray(this.value()) ? (this.value() as readonly unknown[]) : []));
  private readonly form = inject<ElementRef<HTMLFormElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  /**
   * The config of the Autocomplete, merged as the Autocomplete does it. The package build does not see the key that
   * another entry adds to the app-wide config, so the key and its token are not typed here.
   */
  private readonly autocompleteConfig: Signal<CckAutocompleteConfig> = injectComponentConfig(
    'autocomplete' as never,
    CCK_AUTOCOMPLETE_CONFIG as never,
    AUTOCOMPLETE_DEFAULTS as never,
  );
  private readonly requireSelection = computed(() => this.autocompleteConfig().requireSelection === true);
  /** The options of the chips, with the `optionConfig` of the app in them: the panel knows only keys. */
  protected readonly chipOptions = computed(() =>
    getChipOptions(this.options(), this.autocompleteConfig().optionConfig),
  );
  protected readonly noOptionConfig = (): { readonly disabled?: boolean } => ({});
  protected readonly noLimit = Infinity;
  protected readonly chips = computed(() => getFieldChips(this.chipOptions(), this.values()));
  /** Counts the changes that were refused: the Chip list then gets a new array and drops its own. */
  private readonly refused = signal(0);
  protected readonly chipKeys = computed(() => {
    this.refused();
    return this.chips().map((chip) => chip.key);
  });
  /** The values of the last confirm press. */
  private asked: readonly unknown[] | null = null;
  private wasFocused = false;
  protected readonly optionKey = getOptionKey;
  protected readonly keyLabel = (key: string): string =>
    this.options().find((_, index) => getOptionKey(index) === key)?.label ?? key;
  protected readonly selectValue = computed(() => this.value() as string | null);
  /** A radio has a text key (its index): the option values can be any type. */
  protected readonly radioKey = computed(() => {
    const index = this.options().findIndex((option) => Object.is(option.value, this.value()));
    return index < 0 ? null : String(index);
  });
  protected readonly groupKeys = computed(() =>
    this.options().flatMap((option, index) =>
      this.values().some((v) => Object.is(v, option.value)) ? [String(index)] : [],
    ),
  );

  constructor() {
    // A new message is in the document only after the render.
    afterRenderEffect(() => {
      if (this.error() !== null)
        untracked(() => {
          this._reveal();
        });
    });
  }

  /**
   * The value for a confirm press: with chips, the text that is still in the text box is part of it.
   *
   * @param value - The value the dialog holds.
   * @returns The value to check and to answer.
   * @internal
   */
  _complete(value: unknown): unknown {
    if (!this.textBox()) return value;
    this.asked = this.withText(value as readonly unknown[]);
    return this.asked;
  }

  /**
   * Whether a confirm press would now give another value: with chips, the text in the text box is part of it.
   *
   * @param answer - The value of the last confirm press, from {@link _complete}.
   * @param value - The value the dialog holds now.
   * @returns `true` when the two differ.
   * @internal
   */
  _isEdited(answer: unknown, value: unknown): boolean {
    return this.textBox()
      ? isFieldEdited(answer as readonly unknown[], this.withText(value as readonly unknown[]))
      : value !== answer;
  }

  /**
   * With chips, scrolls the body of the dialog, when needed, to the message and then to the text box, which wins
   * without room.
   *
   * @internal
   */
  _reveal(): void {
    const textBox = this.textBox();
    if (!textBox) return;
    for (const element of [this.form.querySelector(`.${fieldErrorAnatomy.classes.root}`), textBox])
      // A test environment may not have the function.
      (element as Partial<Element> | null)?.scrollIntoView?.({ block: 'nearest' });
  }

  protected chipsChanged(keys: readonly string[]): void {
    const held = this.values();
    const next = readFieldChips(this.chipOptions(), held, keys, this.requireSelection());
    // The value the confirm press asked about, for one because its text is a chip now. A new chip takes the text of the
    // box with it; when a chip leaves, a text that stays in the box is part of the value.
    const taken = next.length > held.length || this.withText(next) === next;
    const same = taken && !isFieldEdited(this.asked, next);
    if (next === held) this.refused.update((count) => count + 1);
    else this.changed.emit(same ? (this.asked ?? next) : next);
  }

  /** The text is part of the value, so an edit is a change: a new array tells the dialog. */
  protected textEdited(): void {
    if (isFieldEdited(this.asked, this.withText(this.values()))) this.changed.emit([...this.values()]);
  }

  /** The dialog gives the first focus without a scroll, and before the chips are in the document. */
  protected textFocused(): void {
    if (this.wasFocused) return;
    this.wasFocused = true;
    afterNextRender(
      () => {
        this._reveal();
      },
      { injector: this.injector },
    );
  }

  /** The text box after the chips; `null` for every other field. */
  private textBox(): HTMLInputElement | null {
    return this.f().type === 'autocomplete' && this.f().multiple
      ? this.form.querySelector<HTMLInputElement>('input[role="combobox"]')
      : null;
  }

  private withText(value: readonly unknown[]): readonly unknown[] {
    return addFieldText(this.chipOptions(), value, this.textBox()?.value ?? '', this.requireSelection());
  }

  protected fromKey(key: string | null): unknown {
    return key === null ? null : (this.options()[Number(key)]?.value ?? null);
  }

  protected fromKeys(keys: readonly string[]): unknown {
    return keys
      .map(Number)
      .sort((a, b) => a - b)
      .flatMap((index) => (index in this.options() ? [this.options()[index]?.value] : []));
  }
}
