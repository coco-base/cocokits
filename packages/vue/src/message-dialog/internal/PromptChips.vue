<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue';
import { fieldErrorAnatomy } from '@cocokits/machines/field-error';
import {
  addFieldText,
  getChipOptions,
  getFieldChips,
  getOptionKey,
  isFieldEdited,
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
import { Chip } from '../../chip';
import { ChipList } from '../../chip-list';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { useAutocompleteConfig } from '../../internal/autocomplete-config';
import { Label } from '../../label';
import type { PromptChipsHandle } from '../use-prompt';

/**
 * The field of a Prompt with a `multiple` Autocomplete: one chip per chosen value, and the text box of the Chip list is
 * the input of the Autocomplete. The Root stands around the Form field, whose control is the Chip list.
 *
 * Leaving the text box adds no chip: the dialog would grow between the press and the release on a button, and the click
 * would be lost. The confirm press takes the text that is still in the box.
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
const options = computed(() => getChipOptions(view.value.options, config.value.optionConfig));
const requireSelection = computed(() => config.value.requireSelection === true);
const invalid = computed(() => props.error !== null);
const chips = computed(() => getFieldChips(options.value, props.value));
const keys = computed(() => chips.value.map((chip) => chip.key));

function change(next: readonly string[]): void {
  const values = readFieldChips(options.value, props.value, next, requireSelection.value);
  // The value the confirm press asked about, for one because its text is a chip now. A new chip takes the text of the
  // box with it; when a chip leaves, a text that stays in the box is part of the value.
  const taken = values.length > props.value.length || complete(values) === values;
  const same = taken && !isFieldEdited(asked, values);
  if (values !== props.value) emit('valueChange', same ? (asked ?? values) : values);
}

const list = useTemplateRef<{ readonly element: Element | null; readonly inputElement: HTMLInputElement | null }>(
  'list',
);
const complete = (values = props.value): readonly unknown[] =>
  addFieldText(options.value, values, list.value?.inputElement?.value ?? '', requireSelection.value);

// The values of the last confirm press.
let asked: readonly unknown[] | null = null;
function edited(): void {
  // The text is part of the value, so an edit is a change: a new array tells the dialog.
  if (isFieldEdited(asked, complete())) emit('valueChange', [...props.value]);
}

/** Scrolls the body of the dialog, when needed, to the message and then to the text box, which wins without room. */
function reveal(): void {
  const message = list.value?.element?.closest('form')?.querySelector(`.${fieldErrorAnatomy.classes.root}`);
  for (const element of [message, list.value?.inputElement])
    // A test environment may not have the function.
    (element as Partial<Element> | null | undefined)?.scrollIntoView?.({ block: 'nearest' });
}
// A new message is in the document only after the render.
watch(
  () => props.error,
  (error) => {
    if (error !== null) reveal();
  },
  { flush: 'post' },
);

function focus(): void {
  list.value?.inputElement?.focus({ preventScroll: true });
  reveal();
}
// The Chip list keeps its text to itself, so a new list is the way to an empty text box.
const round = shallowRef(0);

defineExpose<PromptChipsHandle>({
  complete: () => (asked = complete()),
  isEdited: () => isFieldEdited(asked, complete()),
  focus,
  reset: () => {
    asked = null;
    const textBox = list.value?.inputElement;
    if (!textBox?.value) return;
    if (textBox.matches(':focus')) void nextTick(focus);
    round.value += 1;
  },
});
</script>

<template>
  <AutocompleteRoot :key="round">
    <FormField :required="field.required === true" :invalid="invalid">
      <template #label>
        <Label>{{ field.label }}</Label>
      </template>
      <!-- The app-wide config of the Chip list does not change what a Prompt takes. -->
      <ChipList
        ref="list"
        :add-on-blur="false"
        :add-on-paste="false"
        delimiter=""
        :max="Infinity"
        :placeholder="view.placeholder"
        :model-value="keys"
        :invalid="invalid"
        :submitted="invalid"
        @update:model-value="change"
        @input="edited"
      >
        <Chip v-for="chip in chips" :key="chip.key" removable>{{ chip.label }}</Chip>
      </ChipList>
      <template v-if="error !== null" #error>
        <FieldError force>{{ error }}</FieldError>
      </template>
    </FormField>
    <AutocompleteContent>
      <AutocompleteItem
        v-for="(option, index) in options"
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
