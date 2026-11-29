<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles.
import { ref } from 'vue';
import { ChipList, type ChipListEntry, type ChipListItem } from '../../src/chip-list';
const readonlyTags = ref<readonly string[]>([]);
const tags = ref<string[]>([]);
const items = ref<ChipListItem[]>([]);
const entries = ref<ChipListEntry[]>([]);
const onTags = (value: readonly string[]): readonly string[] => value;
</script>

<template>
  <ChipList v-model="readonlyTags" aria-label="Tags" @update:model-value="onTags" />
  <ChipList v-model="tags" aria-label="Tags" />
  <ChipList :model-value="items" aria-label="Items" />
  <ChipList v-model="entries" aria-label="Entries" />
  <!-- vue-tsc checks the prop of a `v-model` and not its write-back, so the write-back is a listener here. -->
  <ChipList :model-value="entries" aria-label="Entries" @update:model-value="(value) => (entries = value)" />
  <!-- AC2 of spec.md, as a listener: vue-tsc 3.3.13 accepts `v-model="items"` here, see build-vue-fix1.md. -->
  <!-- @vue-expect-error the user can add text, which a list of items cannot take back -->
  <ChipList :model-value="items" aria-label="Items" @update:model-value="(value) => (items = value)" />
</template>
