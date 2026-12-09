<script setup lang="ts">
// A type test: `pnpm nx run theme-cocokits-vue:typecheck` fails when a case below does not compile, or when a
// `@vue-expect-error` line compiles. It covers the themed Date field.
import { ref } from 'vue';
import { DateFieldInput, DateFieldRoot } from '../../src/index';
const day = ref<Date | null>(null);
const text = ref<string | null>('2026-12-05');
</script>

<template>
  <DateFieldRoot v-model="day" aria-label="Day" size="lg" />
  <DateFieldRoot :model-value="text" aria-label="Day" default-value="2026-12-05" />
  <DateFieldRoot aria-label="Day" v-slot="{ segments }">
    <DateFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
  </DateFieldRoot>
  <!-- @vue-expect-error `xl` is no size of the theme -->
  <DateFieldRoot aria-label="Day" size="xl" />
</template>
