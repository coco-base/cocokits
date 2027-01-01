<script setup lang="ts">
// A type test: `pnpm nx run vue:typecheck` fails when a slot prop below does not compile, or when a
// `@vue-expect-error` line compiles.
import {
  CalendarCell,
  CalendarCellTrigger,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHead,
  CalendarHeadCell,
  CalendarRoot,
} from '../../src/calendar';
</script>

<template>
  <CalendarRoot v-slot="state" aria-label="Day">
    {{ state.view }}
    <!-- @vue-expect-error the calendar state has no `missing` field -->
    {{ state.missing }}
    <CalendarGrid>
      <CalendarGridHead v-slot="weekday">
        <CalendarHeadCell>{{ weekday.label }}</CalendarHeadCell>
        <!-- @vue-expect-error the weekday has no `missing` field -->
        {{ weekday.missing }}
      </CalendarGridHead>
      <CalendarGridBody v-slot="cell">
        {{ cell.text }}
        <!-- @vue-expect-error the cell of the body has no `missing` field -->
        {{ cell.missing }}
        <CalendarCell>
          <CalendarCellTrigger v-slot="day">
            {{ day.text }}
            <!-- @vue-expect-error the cell of the button has no `missing` field -->
            {{ day.missing }}
          </CalendarCellTrigger>
        </CalendarCell>
      </CalendarGridBody>
    </CalendarGrid>
  </CalendarRoot>
</template>
