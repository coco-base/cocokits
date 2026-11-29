<script setup lang="ts">
// A type test: `pnpm nx run theme-cocokits-vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles. It quotes AC3 of spec.md for the themed Accordion.
import { ref } from 'vue';
import type { AccordionRootEmits } from '@cocokits/vue/accordion';
import { AccordionItem, AccordionRoot, type AccordionRootProps } from '../../src/index';
const many = ref<string[]>([]);
const one = ref<string | undefined>(undefined);
// The default `K = AccordionType`: both types are usable without a type argument.
const defaultProps: AccordionRootProps = {};
const onEmit = (emits: AccordionRootEmits): AccordionRootEmits => emits;
const onOne = (value: string | undefined): string | undefined => value;
defaultProps.type satisfies AccordionRootProps['type'];
onEmit satisfies (emits: AccordionRootEmits) => AccordionRootEmits;
</script>

<template>
  <AccordionRoot v-model="many" type="multiple"><AccordionItem value="a" /></AccordionRoot>
  <AccordionRoot v-model="one" type="single" @update:model-value="onOne" />
  <!-- @vue-expect-error a list bound to a single accordion -->
  <AccordionRoot v-model="many" type="single" />
  <!-- @vue-expect-error a single value bound to a multiple accordion -->
  <AccordionRoot v-model="one" type="multiple" />
</template>
