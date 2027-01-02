<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { focusFirst } from '@cocokits/cdk/focus';
import {
  getChipOptions,
  type MessageDialogField as Field,
  type MessageDialogFieldState,
  type MessageDialogOption,
} from '@cocokits/machines/message-dialog';
import {
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteItemIndicator,
  AutocompleteItemText,
  AutocompleteRoot,
} from '../../autocomplete';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Input } from '../../input';
import { useAutocompleteConfig } from '../../internal/autocomplete-config';
import { Label } from '../../label';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import {
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from '../../select';
import { Textarea } from '../../textarea';
import type { PromptChipsHandle, PromptControlHandle } from '../use-prompt';
import PromptChips from './PromptChips.vue';

defineOptions({ name: 'CckPromptControl' });

type Options = readonly MessageDialogOption<unknown>[];
/** The members the choice types share; the `type` of the field says which of them it has. */
interface ChoiceField {
  readonly options: Options;
  readonly multiple?: boolean;
  readonly placeholder?: string;
}

const props = defineProps<{
  /** The field of the Prompt. */
  readonly field: Field<unknown>;
  /** The value the field holds. */
  readonly value: MessageDialogFieldState;
  /** The text of the error; `null` when there is none. */
  readonly error: string | null;
}>();
const emit = defineEmits<{
  /** The user changed the value. */
  valueChange: [value: MessageDialogFieldState];
  /** The confirm press from a key (Enter in a one-line field). */
  enter: [];
}>();

// A control counts as submitted only while there is an error: a required empty one must not look wrong before the
// first confirm press.
const invalid = computed(() => props.error !== null);
const choice = computed(() => props.field as unknown as ChoiceField);
const options = computed<Options>(() => choice.value.options);
const autocompleteConfig = useAutocompleteConfig(() => ({}));
// The Autocomplete asks the app-wide `optionConfig` only for an item without `disabled`, so it is asked here.
const suggestions = computed(() => getChipOptions(options.value, autocompleteConfig.value.optionConfig));
// A Radio and a Checkbox value is a string, an option value is any: the controls are keyed by position.
const keys = computed(() => options.value.map((_, index) => String(index)));
const indexOf = (item: unknown): string | null => {
  const index = options.value.findIndex((option) => Object.is(option.value, item));
  return index < 0 ? null : String(index);
};
// The list is not mounted while it is closed, so the input reads the label of a value from the options.
// A value that is no option is a typed text, which is its own label.
const labelOf = (item: unknown): string =>
  options.value.find((option) => Object.is(option.value, item))?.label ?? String(item);
const radioKey = computed(() => indexOf(props.value));
const checkedKeys = computed(() =>
  (props.value as readonly unknown[]).map((item) => indexOf(item)).filter((key): key is string => key !== null),
);
const items = computed(() =>
  options.value.map(({ value: itemValue, label, disabled }) => ({ value: itemValue, label, disabled })),
);

function pickRadio(next: string | null): void {
  emit('valueChange', next === null ? null : ((options.value[Number(next)]?.value ?? null) as MessageDialogFieldState));
}
function pickChecked(next: readonly string[]): void {
  // Keep the order of the options, not the order of the clicks.
  emit(
    'valueChange',
    options.value.filter((_, index) => next.includes(String(index))).map((option) => option.value),
  );
}
/** An Enter in a one-line field is the confirm press: it is taken here, so the browser sends no submit of its own. */
function enterConfirms(event: KeyboardEvent): void {
  if (event.key !== 'Enter' || event.isComposing) return;
  event.preventDefault();
  emit('enter');
}
// The Autocomplete takes no such listener. It chooses the highlighted option or takes the typed text first, and stops
// the submit when the list took the key; else the browser submits the form.

const chips = useTemplateRef<PromptChipsHandle>('chips');
defineExpose<PromptControlHandle>({
  complete: (value) => (chips.value ? chips.value.complete() : value),
  isEdited: () => chips.value?.isEdited(),
  focus: (form) => {
    if (chips.value) chips.value.focus();
    else focusFirst(form);
  },
  reset: () => chips.value?.reset(),
});
</script>

<template>
  <PromptChips
    v-if="field.type === 'autocomplete' && choice.multiple === true"
    ref="chips"
    :field="field"
    :value="value as readonly unknown[]"
    :error="error"
    @value-change="emit('valueChange', $event)"
  />
  <FormField v-else :required="field.required === true" :invalid="invalid">
    <template v-if="field.type !== 'checkbox'" #label>
      <Label>{{ field.label }}</Label>
    </template>
    <Input
      v-if="field.type === 'input'"
      :type="field.inputType ?? 'text'"
      :placeholder="field.placeholder"
      :model-value="value as string"
      :invalid="invalid"
      :submitted="invalid"
      @update:model-value="emit('valueChange', $event)"
      @keydown="enterConfirms"
    />
    <Textarea
      v-else-if="field.type === 'textarea'"
      :placeholder="field.placeholder"
      :rows="field.rows"
      :model-value="value as string"
      :invalid="invalid"
      :submitted="invalid"
      @update:model-value="emit('valueChange', $event)"
    />
    <SelectRoot
      v-else-if="field.type === 'select'"
      :multiple="choice.multiple === true"
      :model-value="value as never"
      :items="items"
      :invalid="invalid"
      :submitted="invalid"
      @update:model-value="emit('valueChange', $event as MessageDialogFieldState)"
    >
      <SelectTrigger>
        <SelectValue :placeholder="choice.placeholder ?? ''" />
        <SelectIcon />
      </SelectTrigger>
      <SelectContent>
        <SelectItem
          v-for="(option, index) in options"
          :key="keys[index]"
          :value="option.value"
          :disabled="option.disabled === true"
        >
          <SelectItemIndicator />
          <SelectItemText>{{ option.label }}</SelectItemText>
        </SelectItem>
      </SelectContent>
    </SelectRoot>
    <RadioGroup
      v-else-if="field.type === 'radio'"
      :model-value="radioKey"
      :submitted="invalid"
      @update:model-value="pickRadio"
    >
      <Radio
        v-for="(option, index) in options"
        :key="keys[index]"
        :value="keys[index]"
        :disabled="option.disabled === true"
      >
        {{ option.label }}
      </Radio>
    </RadioGroup>
    <Checkbox
      v-else-if="field.type === 'checkbox'"
      :model-value="value as boolean"
      :invalid="invalid"
      :submitted="invalid"
      @update:model-value="emit('valueChange', $event)"
    >
      {{ field.label }}
    </Checkbox>
    <CheckboxGroup
      v-else-if="field.type === 'checkbox-group'"
      :model-value="checkedKeys"
      :submitted="invalid"
      @update:model-value="pickChecked"
    >
      <Checkbox
        v-for="(option, index) in options"
        :key="keys[index]"
        :value="keys[index]"
        :disabled="option.disabled === true"
      >
        {{ option.label }}
      </Checkbox>
    </CheckboxGroup>
    <AutocompleteRoot
      v-else-if="field.type === 'autocomplete'"
      :model-value="value as never"
      :invalid="invalid"
      :submitted="invalid"
      @update:model-value="emit('valueChange', $event as MessageDialogFieldState)"
    >
      <AutocompleteInput :placeholder="choice.placeholder" :display-value="labelOf" />
      <AutocompleteContent>
        <AutocompleteItem
          v-for="(option, index) in suggestions"
          :key="keys[index]"
          :value="option.value"
          :disabled="option.disabled === true"
        >
          <AutocompleteItemIndicator />
          <AutocompleteItemText>{{ option.label }}</AutocompleteItemText>
        </AutocompleteItem>
      </AutocompleteContent>
    </AutocompleteRoot>
    <template v-if="error !== null" #error>
      <FieldError force>{{ error }}</FieldError>
    </template>
  </FormField>
</template>
