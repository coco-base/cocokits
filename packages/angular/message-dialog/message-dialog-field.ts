import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CckCheckbox } from '@cocokits/angular/checkbox';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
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
import {
  getFieldChips,
  getOptionKey,
  readFieldChips,
  type MessageDialogField,
  type MessageDialogOption,
} from '@cocokits/machines/message-dialog';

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
            <!-- One chip per chosen value. addOnBlur: a press on Confirm takes the typed text too. -->
            <cck-chip-list
              addOnBlur
              [cckAutocomplete]="suggestions"
              [placeholder]="f().placeholder ?? ''"
              [value]="chipKeys()"
              (valueChange)="changed.emit(fromChips($event, suggestions._config().requireSelection))"
            >
              @for (chip of chips(); track $index) {
                <cck-chip removable>{{ chip.label }}</cck-chip>
              }
            </cck-chip-list>
            <cck-autocomplete #suggestions="cckAutocomplete" multiple [displayWith]="keyLabel">
              @for (option of options(); track $index) {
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
  protected readonly chips = computed(() => getFieldChips(this.options(), this.values()));
  protected readonly chipKeys = computed(() => this.chips().map((chip) => chip.key));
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

  protected fromChips(keys: readonly string[], requireSelection: boolean): unknown {
    return readFieldChips(this.options(), this.values(), keys, requireSelection);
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
