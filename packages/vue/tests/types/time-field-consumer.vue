<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a `v-model` below does not compile, or when a
// `@vue-expect-error` line compiles.
import { ref } from 'vue';
import { TimeFieldInput, TimeFieldRoot, provideTimeFieldConfig } from '../../src/time-field';
import type { TimeFieldInputProps, FieldSegment } from '../../src/time-field';
const time = ref<Date | null>(null);
provideTimeFieldConfig({ hourCycle: 24, granularity: 'second', labels: { hourPlaceholder: 'hh' } });

const segment: FieldSegment = { id: 'x', type: 'day', text: '1', isPlaceholder: false, isEditable: true };
// @ts-expect-error `part` is no prop of the Input
const withPart: TimeFieldInputProps = { segment, part: 'day' };
// @ts-expect-error `segmentId` is no prop of the Input
const withSegmentId: TimeFieldInputProps = { segment, segmentId: 'x' };
</script>

<template>
  <TimeFieldRoot v-model="time" aria-label="Start" min="09:00" max="17:00" granularity="second" :hour-cycle="12" />
  <TimeFieldRoot default-value="2026-12-05T14:35:00" aria-label="Start" name="start" required />
  <TimeFieldRoot v-slot="{ segments }" aria-label="Start">
    <TimeFieldInput v-for="segment in segments" :key="segment.id" :segment="segment">
      {{ segment.text }}
      <!-- @vue-expect-error a segment has no `missing` field -->
      {{ segment.missing }}
    </TimeFieldInput>
  </TimeFieldRoot>
  <!-- @vue-expect-error the granularity is hour, minute or second -->
  <TimeFieldRoot granularity="day" aria-label="Start" />
  <!-- @vue-expect-error the hour cycle is 12 or 24 -->
  <TimeFieldRoot :hour-cycle="16" aria-label="Start" />
  <!-- reads the refused objects above -->
  {{ [withPart, withSegmentId] }}
</template>
