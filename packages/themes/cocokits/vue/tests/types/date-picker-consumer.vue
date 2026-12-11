<script setup lang="ts">
// A type test: `pnpm nx run theme-cocokits-vue:typecheck` fails when a case below does not compile, or when a
// `@vue-expect-error` line compiles. It covers the themed Date picker and Date range picker.
import { ref } from 'vue';
import { DatePickerField, DatePickerRoot, DatePickerTrigger, DateRangePickerRoot } from '../../src/index';
const day = ref<Date | null>(null);
const trip = ref<{ start: Date; end: Date } | null>(null);
const open = ref(false);
</script>

<template>
  <DatePickerRoot v-model="day" v-model:open="open" aria-label="Day" size="lg" />
  <DatePickerRoot aria-label="Day" default-value="2026-12-05" close-on-select>
    <DatePickerField />
    <DatePickerTrigger />
  </DatePickerRoot>
  <DateRangePickerRoot v-model="trip" aria-label="Trip" size="sm" />
  <!-- @vue-expect-error `xl` is no size of the theme -->
  <DatePickerRoot aria-label="Day" size="xl" />
  <!-- @vue-expect-error `xl` is no size of the theme -->
  <DateRangePickerRoot aria-label="Trip" size="xl" />
</template>
