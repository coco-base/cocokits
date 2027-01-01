<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a case below does not compile, or when a
// `@vue-expect-error` line compiles.
import { DatePickerField, DatePickerInput, DatePickerRoot } from '../../src/date-picker';
import type { DatePickerInputProps, FieldSegment } from '../../src/date-picker';

const segment: FieldSegment = { id: 'x', type: 'day', text: '1', isPlaceholder: false, isEditable: true };
// @ts-expect-error `part` is no prop of the Input
const withPart: DatePickerInputProps = { segment, part: 'day' };
// @ts-expect-error `segmentId` is no prop of the Input
const withSegmentId: DatePickerInputProps = { segment, segmentId: 'x' };
</script>

<template>
  <DatePickerRoot aria-label="Visit">
    <DatePickerField v-slot="{ segments }">
      <DatePickerInput v-for="segment in segments" :key="segment.id" :segment="segment">
        {{ segment.text }}
        <!-- @vue-expect-error a segment has no `missing` field -->
        {{ segment.missing }}
      </DatePickerInput>
    </DatePickerField>
  </DatePickerRoot>
  <!-- @vue-expect-error the Input needs its segment -->
  <DatePickerInput />
  <!-- reads the refused objects above -->
  {{ [withPart, withSegmentId] }}
</template>
