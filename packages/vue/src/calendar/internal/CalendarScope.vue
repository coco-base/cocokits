<script setup lang="ts" generic="T">
import { computed, provide, type ComputedRef, type InjectionKey } from 'vue';

defineOptions({ name: 'CckCalendarScope' });

const props = defineProps<{
  /** The key that the parts inside read the value with. */
  readonly scopeKey: InjectionKey<ComputedRef<T>>;
  /** The state of one grid, weekday or cell. */
  readonly value: T;
}>();
defineSlots<{ default?(): unknown }>();

provide(
  props.scopeKey,
  computed(() => props.value),
);
</script>

<template>
  <slot />
</template>
