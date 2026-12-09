import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { CckCheckbox } from '@cocokits/angular/checkbox';
import { CckAutocompleteImports } from '@cocokits/angular/autocomplete';
import { CckCheckboxGroup } from '@cocokits/angular/checkbox-group';
import { CckFieldError } from '@cocokits/angular/field-error';
import { CckFormField } from '@cocokits/angular/form-field';
import { CckInput } from '@cocokits/angular/input';
import { CckLabel } from '@cocokits/angular/label';
import { CckRadio } from '@cocokits/angular/radio';
import { CckRadioGroup } from '@cocokits/angular/radio-group';
import { CckSelect } from '@cocokits/angular/select';
import { CckSelectOption } from '@cocokits/angular/select';
import { CckTextarea } from '@cocokits/angular/textarea';
import type { MessageDialogField, MessageDialogOption } from '@cocokits/machines/message-dialog';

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
 * The one control of a Prompt inside its Form field, with the label and the error. The value is kept by the dialog;
 * this component shows it and reports each change of the user.
 *
 * @internal
 */
@Component({
  selector: 'cck-message-dialog-field',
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
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: contents' },
  template: `
    <cck-form-field [invalid]="error() !== null" [required]="!!f().required">
      @switch (f().type) {
        @case ('input') {
          <input
            cckInput
            [type]="f().inputType"
            [placeholder]="f().placeholder ?? ''"
            [value]="text()"
            (valueChange)="changed.emit($event)"
          />
        }
        @case ('textarea') {
          <textarea
            cckTextarea
            [rows]="f().rows ?? 3"
            [placeholder]="f().placeholder ?? ''"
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
          <input
            [cckAutocomplete]="auto"
            [placeholder]="f().placeholder ?? ''"
            [value]="value()"
            (valueChange)="changed.emit($event)"
          />
          <cck-autocomplete #auto="cckAutocomplete" [multiple]="!!f().multiple" [displayWith]="optionLabel">
            @for (option of options(); track $index) {
              <cck-autocomplete-option [value]="option.value" [disabled]="!!option.disabled">{{
                option.label
              }}</cck-autocomplete-option>
            }
          </cck-autocomplete>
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
          <cck-checkbox-group
            [aria-label]="f().label"
            [value]="groupKeys()"
            (valueChange)="changed.emit(fromKeys($event))"
          >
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
  protected readonly selectValue = computed(() => this.value() as string | null);
  /** A radio has a text key (its index): the option values can be any type. */
  protected readonly radioKey = computed(() => {
    const index = this.options().findIndex((option) => Object.is(option.value, this.value()));
    return index < 0 ? null : String(index);
  });
  protected readonly groupKeys = computed(() => {
    const values = Array.isArray(this.value()) ? (this.value() as readonly unknown[]) : [];
    return this.options().flatMap((option, index) =>
      values.some((v) => Object.is(v, option.value)) ? [String(index)] : [],
    );
  });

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
