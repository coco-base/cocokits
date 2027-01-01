<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles.
import { ref } from 'vue';
import { DateFieldInput, DateFieldRoot, provideDateFieldConfig } from '../../src/date-field';
import type { DateFieldInputProps, FieldSegment } from '../../src/date-field';
const day = ref<Date | null>(null);
const text = ref<string | null>('2026-12-05');
provideDateFieldConfig({ labels: { yearPlaceholder: 'jjjj' } });

const segment: FieldSegment = { id: 'x', type: 'day', text: '1', isPlaceholder: false, isEditable: true };
// @ts-expect-error `part` is no prop of the Input
const withPart: DateFieldInputProps = { segment, part: 'day' };
// @ts-expect-error `segmentId` is no prop of the Input
const withSegmentId: DateFieldInputProps = { segment, segmentId: 'x' };
</script>

<template>
  <DateFieldRoot v-model="day" aria-label="Day" :min="'2026-01-01'" :max="new Date(2026, 11, 31)" />
  <DateFieldRoot v-model="text" aria-label="Day" locale="de-DE" />
  <DateFieldRoot default-value="2026-12-05" aria-label="Day" name="day" form="f" required readonly />
  <DateFieldRoot v-slot="{ segments }" aria-label="Day" as="section">
    <DateFieldInput v-for="segment in segments" :key="segment.id" :segment="segment">
      {{ segment.text }}
      <!-- @vue-expect-error a segment has no `missing` field -->
      {{ segment.missing }}
    </DateFieldInput>
  </DateFieldRoot>
  <!-- @vue-expect-error a number is not a date -->
  <DateFieldRoot :model-value="5" aria-label="Day" />
  <!-- @vue-expect-error the Input needs its segment -->
  <DateFieldInput />
  <!-- reads the refused objects above -->
  {{ [withPart, withSegmentId] }}
</template>
