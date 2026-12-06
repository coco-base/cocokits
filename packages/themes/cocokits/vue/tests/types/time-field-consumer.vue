<script setup lang="ts">
// A type test: `pnpm nx run theme-cocokits-vue:typecheck` fails when a case below does not compile, or when a
// `@vue-expect-error` line compiles. It covers the themed Time field.
import { ref } from 'vue';
import { TimeFieldInput, TimeFieldRoot } from '../../src/index';
const time = ref<Date | null>(null);
</script>

<template>
  <TimeFieldRoot v-model="time" aria-label="Start" size="sm" granularity="second" :hour-cycle="12" />
  <TimeFieldRoot aria-label="Start" v-slot="{ segments }">
    <TimeFieldInput v-for="s in segments" :key="s.id" :part="s.part" :segment-id="s.id" />
  </TimeFieldRoot>
  <!-- @vue-expect-error `xl` is no size of the theme -->
  <TimeFieldRoot aria-label="Start" size="xl" />
  <!-- @vue-expect-error the hour cycle is 12 or 24 -->
  <TimeFieldRoot aria-label="Start" :hour-cycle="13" />
</template>
