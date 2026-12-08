<script setup lang="ts">
import CalendarGrid from '../CalendarGrid.vue';
import CalendarHeader from '../CalendarHeader.vue';
import CalendarNext from '../CalendarNext.vue';
import CalendarPrev from '../CalendarPrev.vue';
import CalendarViewTrigger from '../CalendarViewTrigger.vue';

defineOptions({ name: 'CckCalendarDefaultLayout' });
</script>

<template>
  <CalendarHeader>
    <CalendarPrev />
    <CalendarViewTrigger />
    <CalendarNext />
  </CalendarHeader>
  <CalendarGrid />
</template>
