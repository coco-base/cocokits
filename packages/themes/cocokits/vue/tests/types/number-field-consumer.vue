<script setup lang="ts">
// A type test: `pnpm nx run theme-cocokits-vue:typecheck` fails when a case below does not compile, or when a
// `@vue-expect-error` line compiles. It checks the options of the themed Number field.
import { ref } from 'vue';
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from '../../src/index';
const quantity = ref<number | null>(1);
</script>

<template>
  <NumberFieldRoot v-model="quantity" size="lg" :min="0" :max="10">
    <NumberFieldDecrement />
    <NumberFieldInput aria-label="Quantity" />
    <NumberFieldIncrement />
  </NumberFieldRoot>
  <NumberFieldRoot :model-value="null" :size="null"><NumberFieldInput aria-label="Quantity" /></NumberFieldRoot>
  <NumberFieldRoot stepper-layout="stacked"><NumberFieldInput aria-label="Quantity" /></NumberFieldRoot>
  <NumberFieldRoot :stepper-layout="null"><NumberFieldInput aria-label="Quantity" /></NumberFieldRoot>
  <!-- @vue-expect-error the stepper layout is one of the theme values -->
  <NumberFieldRoot stepper-layout="inline"><NumberFieldInput aria-label="Quantity" /></NumberFieldRoot>
  <!-- @vue-expect-error the size is one of the theme values -->
  <NumberFieldRoot size="huge"><NumberFieldInput aria-label="Quantity" /></NumberFieldRoot>
</template>
