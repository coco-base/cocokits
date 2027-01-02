'use client';

import { useMemo, type KeyboardEvent, type ReactElement } from 'react';
import {
  getFieldChips,
  getOptionKey,
  readFieldChips,
  type MessageDialogField as Field,
  type MessageDialogFieldState,
  type MessageDialogOption,
} from '@cocokits/machines/message-dialog';
import { Autocomplete } from '../autocomplete';
import { useAutocompleteConfig } from '../internal/autocomplete-config';
import { Checkbox } from '../checkbox';
import { CheckboxGroup } from '../checkbox-group';
import { Chip } from '../chip';
import { ChipList } from '../chip-list';
import { FieldError } from '../field-error';
import { FormField } from '../form-field';
import { Input } from '../input';
import { Label } from '../label';
import { Radio } from '../radio';
import { RadioGroup } from '../radio-group';
import { Select } from '../select';
import { Textarea } from '../textarea';

/** What the controls of one field get from the Prompt. */
export interface PromptControlProps {
  readonly field: Field<unknown>;
  readonly value: MessageDialogFieldState;
  readonly onValueChange: (value: MessageDialogFieldState) => void;
  /** The text of the error; `null` when there is none. */
  readonly error: string | null;
  /** The confirm press from a key (Enter in a one-line field). */
  readonly onEnter: () => void;
}

type Options = readonly MessageDialogOption<unknown>[];

/** An Enter in a one-line field is the confirm press: it is taken here, so the browser sends no submit of its own. */
function enterConfirms(onEnter: () => void): (event: KeyboardEvent<HTMLElement>) => void {
  return (event) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    event.preventDefault();
    onEnter();
  };
}

/** The options of a choice field, keyed by position: a Radio and a Checkbox value is a string, an option value is any. */
function useKeyed(options: Options): readonly string[] {
  return useMemo(() => options.map((_, index) => String(index)), [options]);
}

const isChips = (field: Field<unknown>): boolean => field.type === 'autocomplete' && field.multiple === true;

const indexOf = (options: Options, value: unknown): string | null => {
  const index = options.findIndex((option) => Object.is(option.value, value));
  return index < 0 ? null : String(index);
};

function RadioControl({ field, value, onValueChange, error }: PromptControlProps): ReactElement {
  const options = (field as { readonly options: Options }).options;
  const keys = useKeyed(options);
  return (
    <RadioGroup
      value={indexOf(options, value)}
      onValueChange={(next) => {
        onValueChange(next === null ? null : ((options[Number(next)]?.value ?? null) as MessageDialogFieldState));
      }}
      submitted={error !== null}
    >
      {options.map((option, index) => (
        <Radio key={keys[index]} value={keys[index]} disabled={option.disabled === true}>
          {option.label}
        </Radio>
      ))}
    </RadioGroup>
  );
}

function CheckboxGroupControl({ field, value, onValueChange, error }: PromptControlProps): ReactElement {
  const options = (field as { readonly options: Options }).options;
  const keys = useKeyed(options);
  const chosen = (value as readonly unknown[]).map((item) => indexOf(options, item)).filter((key) => key !== null);
  return (
    <CheckboxGroup
      value={chosen}
      onValueChange={(next) => {
        // Keep the order of the options, not the order of the clicks.
        onValueChange(options.filter((_, index) => next.includes(String(index))).map((option) => option.value));
      }}
      submitted={error !== null}
    >
      {options.map((option, index) => (
        <Checkbox key={keys[index]} value={keys[index]} disabled={option.disabled === true}>
          {option.label}
        </Checkbox>
      ))}
    </CheckboxGroup>
  );
}

function SelectControl({ field, value, onValueChange, error }: PromptControlProps): ReactElement {
  const { options, multiple, placeholder } = field as {
    readonly options: Options;
    readonly multiple?: boolean;
    readonly placeholder?: string;
  };
  const items = useMemo(
    () => options.map(({ value: itemValue, label, disabled }) => ({ value: itemValue, label, disabled })),
    [options],
  );
  return (
    <Select.Root<unknown, boolean>
      multiple={multiple === true}
      value={value}
      onValueChange={(next) => {
        onValueChange(next as MessageDialogFieldState);
      }}
      items={items}
      invalid={error !== null}
      submitted={error !== null}
    >
      <Select.Trigger>
        <Select.Value placeholder={placeholder ?? ''} />
        <Select.Icon />
      </Select.Trigger>
      <Select.Content>
        {options.map((option, index) => (
          <Select.Item key={index} value={option.value} disabled={option.disabled === true}>
            <Select.ItemIndicator />
            <Select.ItemText>{option.label}</Select.ItemText>
          </Select.Item>
        ))}
      </Select.Content>
    </Select.Root>
  );
}

interface SuggestField {
  readonly options: Options;
  readonly multiple?: boolean;
  readonly placeholder?: string;
}

/** The list of an Autocomplete field. `valueOf` gives the value of an item: the value of the option, or its key. */
function Suggestions({
  options,
  valueOf,
}: {
  readonly options: Options;
  readonly valueOf: (option: MessageDialogOption<unknown>, index: number) => unknown;
}): ReactElement {
  return (
    <Autocomplete.Content>
      {options.map((option, index) => (
        <Autocomplete.Item key={index} value={valueOf(option, index)} disabled={option.disabled === true}>
          <Autocomplete.ItemIndicator />
          <Autocomplete.ItemText>{option.label}</Autocomplete.ItemText>
        </Autocomplete.Item>
      ))}
    </Autocomplete.Content>
  );
}

/**
 * The input takes no Enter listener of the Prompt. The Autocomplete chooses the highlighted option or takes the typed
 * text first, and stops the submit when the list took the key; else the browser submits the form.
 */
function AutocompleteControl({ field, value, onValueChange, error }: PromptControlProps): ReactElement {
  const { options, placeholder } = field as unknown as SuggestField;
  // A value that is no option is a typed text, which is its own label.
  const labelOf = (item: unknown): string =>
    options.find((option) => Object.is(option.value, item))?.label ?? String(item);
  return (
    <Autocomplete.Root<unknown>
      value={value}
      onValueChange={(next) => {
        onValueChange(next as MessageDialogFieldState);
      }}
      itemToStringLabel={labelOf}
      invalid={error !== null}
      submitted={error !== null}
    >
      <Autocomplete.Input placeholder={placeholder} />
      <Suggestions options={options} valueOf={(option) => option.value} />
    </Autocomplete.Root>
  );
}

/** The chosen values of a `multiple` Autocomplete field, one chip each; its text box is the input of the Autocomplete. */
function ChipsControl({ field, value, onValueChange, error }: PromptControlProps): ReactElement {
  const { options, placeholder } = field as unknown as SuggestField;
  const { requireSelection } = useAutocompleteConfig({});
  const held = value as readonly unknown[];
  const chips = getFieldChips(options, held);
  return (
    <ChipList
      value={chips.map((chip) => chip.key)}
      onValueChange={(keys) => {
        onValueChange(readFieldChips(options, held, keys, requireSelection));
      }}
      // A press on Confirm takes the typed text too.
      addOnBlur
      placeholder={placeholder}
      invalid={error !== null}
      submitted={error !== null}
    >
      {chips.map((chip, index) => (
        // By position, as the list keys its own chips: a start value can hold a value twice.
        <Chip key={index} removable>
          {chip.label}
        </Chip>
      ))}
    </ChipList>
  );
}

/**
 * The control of the field type; the label, the error and the Form field are the caller's. A control counts as
 * submitted only while there is an error: a required empty one must not look wrong before the first confirm press.
 */
function Control(props: PromptControlProps): ReactElement | null {
  const { field, value, onValueChange, error, onEnter } = props;
  const invalid = error !== null;
  switch (field.type) {
    case 'input':
      return (
        <Input
          type={field.inputType ?? 'text'}
          placeholder={field.placeholder}
          value={value as string}
          onValueChange={onValueChange}
          onKeyDown={enterConfirms(onEnter)}
          invalid={invalid}
          submitted={invalid}
        />
      );
    case 'textarea':
      return (
        <Textarea
          placeholder={field.placeholder}
          rows={field.rows}
          value={value as string}
          onValueChange={onValueChange}
          invalid={invalid}
          submitted={invalid}
        />
      );
    case 'select':
      return <SelectControl {...props} />;
    case 'radio':
      return <RadioControl {...props} />;
    case 'checkbox':
      return (
        <Checkbox checked={value as boolean} onCheckedChange={onValueChange} invalid={invalid} submitted={invalid}>
          {field.label}
        </Checkbox>
      );
    case 'checkbox-group':
      return <CheckboxGroupControl {...props} />;
    case 'autocomplete':
      return isChips(field) ? <ChipsControl {...props} /> : <AutocompleteControl {...props} />;
    default:
      return null;
  }
}

/** The one Form field of a Prompt: its label, its control and the error. */
export function PromptControl(props: PromptControlProps): ReactElement {
  const { field, error } = props;
  const label = field.type === 'checkbox' ? undefined : <Label>{field.label}</Label>;
  const formField = (
    <FormField
      label={label}
      required={field.required === true}
      invalid={error !== null}
      error={error === null ? undefined : <FieldError force>{error}</FieldError>}
    >
      <Control {...props} />
    </FormField>
  );
  if (!isChips(field)) return formField;
  // The Root stands around the Form field, whose control is the Chip list.
  const { options } = field as unknown as SuggestField;
  return (
    <Autocomplete.Root
      itemToStringLabel={(key) => options.find((_, index) => getOptionKey(index) === key)?.label ?? key}
    >
      {formField}
      <Suggestions options={options} valueOf={(_, index) => getOptionKey(index)} />
    </Autocomplete.Root>
  );
}
