<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles.
import { ref } from 'vue';
import {
  NumberFieldDecrement,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldRoot,
  type NumberFieldRootProps,
} from '../../src/number-field';
const quantity = ref<number | null>(2);
const price = ref(1.5);
const options: NumberFieldRootProps['formatOptions'] = { style: 'currency', currency: 'EUR' };
</script>

<template>
  <NumberFieldRoot v-model="quantity" :min="1" :max="10" :step="1" :large-step="5" locale="de-DE">
    <NumberFieldDecrement />
    <NumberFieldInput aria-label="Quantity" inputmode="numeric" />
    <NumberFieldIncrement :disabled="false">More</NumberFieldIncrement>
  </NumberFieldRoot>
  <NumberFieldRoot :model-value="price" :format-options="options" :labels="{ increment: 'Up' }" name="price" />
  <!-- @vue-expect-error a text is no number -->
  <NumberFieldRoot model-value="text" />
  <!-- @vue-expect-error the labels have two keys -->
  <NumberFieldRoot :labels="{ plus: 'Up' }" />
</template>
