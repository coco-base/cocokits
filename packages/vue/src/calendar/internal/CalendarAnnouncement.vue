<script setup lang="ts">
import { computed, mergeProps } from 'vue';
import { calendarAnatomy } from '@cocokits/machines/calendar';
import { visuallyHiddenStyle } from '@cocokits/utils';
import { useThemeAttrs } from '@cocokits/vue-core';
import { useCalendarContext } from '../calendar.context';
import { toCalendarVueProps } from '../calendar-vue-props';

defineOptions({ name: 'CckCalendarAnnouncement' });

const ctx = useCalendarContext('CalendarAnnouncement');
const themeAttrs = useThemeAttrs(calendarAnatomy);
const bound = computed(() =>
  mergeProps(themeAttrs.value.announcement, toCalendarVueProps(ctx.parts.value.announcement)),
);
</script>

<template>
  <span v-bind="bound" :style="visuallyHiddenStyle">{{ ctx.parts.value.announcement.text }}</span>
</template>
