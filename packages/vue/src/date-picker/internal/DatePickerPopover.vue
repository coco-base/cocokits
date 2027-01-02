<script setup lang="ts">
import { computed, provide } from 'vue';
import { POPOVER_OWNER_KEY } from '../../internal/popover-context';
import { PopoverRoot } from '../../popover';
import type { DatePickerRoot } from '../use-date-picker-root';

/** The popover of both picker roots. The picker keeps the open state, and the popover shows it. */
defineOptions({ name: 'CckDatePickerPopover' });

const props = defineProps<{
  /** What the root of the picker made in its setup. */
  readonly root: DatePickerRoot;
}>();
defineSlots<{
  /** The parts of the picker and its hidden inputs. */
  default?(): unknown;
}>();

const open = computed(() => props.root.open.value);
provide(POPOVER_OWNER_KEY, open);
</script>

<template>
  <PopoverRoot :open="open" modal @update:open="root.onPopoverOpen">
    <slot />
  </PopoverRoot>
</template>
