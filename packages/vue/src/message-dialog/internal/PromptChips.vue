<script setup lang="ts">
import { computed } from 'vue';
import {
  getFieldChips,
  getOptionKey,
  readFieldChips,
  type MessageDialogField as Field,
  type MessageDialogFieldState,
  type MessageDialogOption,
} from '@cocokits/machines/message-dialog';
import {
  AutocompleteContent,
  AutocompleteItem,
  AutocompleteItemIndicator,
  AutocompleteItemText,
  AutocompleteRoot,
} from '../../autocomplete';
import { useAutocompleteConfig } from '../../internal/autocomplete-config';
import { Chip } from '../../chip';
import { ChipList } from '../../chip-list';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Label } from '../../label';

/**
 * The field of a Prompt with a `multiple` Autocomplete: one chip per chosen value, and the text box of the Chip list is
 * the input of the Autocomplete. The Root stands around the Form field, whose control is the Chip list.
 */
defineOptions({ name: 'CckPromptChips' });

const props = defineProps<{
  /** The field of the Prompt. */
  readonly field: Field<unknown>;
  /** The values the field holds. */
  readonly value: readonly unknown[];
  /** The text of the error; `null` when there is none. */
  readonly error: string | null;
}>();
const emit = defineEmits<{
  /** The user changed the value. */
  valueChange: [value: MessageDialogFieldState];
}>();

const view = computed(
  () =>
    props.field as unknown as {
      readonly options: readonly MessageDialogOption<unknown>[];
      readonly placeholder?: string;
    },
);
const config = useAutocompleteConfig(() => ({}));
const invalid = computed(() => props.error !== null);
const chips = computed(() => getFieldChips(view.value.options, props.value));
const keys = computed(() => chips.value.map((chip) => chip.key));

function change(next: readonly string[]): void {
  emit('valueChange', readFieldChips(view.value.options, props.value, next, config.value.requireSelection));
}
</script>

<template>
  <AutocompleteRoot>
    <FormField :required="field.required === true" :invalid="invalid">
      <template #label>
        <Label>{{ field.label }}</Label>
      </template>
      <!-- `add-on-blur`: a press on Confirm takes the typed text too. -->
      <ChipList
        add-on-blur
        :placeholder="view.placeholder"
        :model-value="keys"
        :invalid="invalid"
        :submitted="invalid"
        @update:model-value="change"
      >
        <!-- By position: a start value can hold a value twice. -->
        <Chip v-for="(chip, index) in chips" :key="index" removable>{{ chip.label }}</Chip>
      </ChipList>
      <template v-if="error !== null" #error>
        <FieldError force>{{ error }}</FieldError>
      </template>
    </FormField>
    <AutocompleteContent>
      <AutocompleteItem
        v-for="(option, index) in view.options"
        :key="index"
        :value="getOptionKey(index)"
        :disabled="option.disabled === true"
      >
        <AutocompleteItemIndicator />
        <AutocompleteItemText>{{ option.label }}</AutocompleteItemText>
      </AutocompleteItem>
    </AutocompleteContent>
  </AutocompleteRoot>
</template>
