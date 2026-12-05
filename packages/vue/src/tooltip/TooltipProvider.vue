<script setup lang="ts">
import { computed, inject, provide } from 'vue';
import { createTooltipGroup } from '@cocokits/machines/tooltip';
import { provideTooltipConfig, useTooltipConfig } from './tooltip.config';
import { TOOLTIP_PROVIDER_KEY } from './tooltip.context';
import type { TooltipConfig } from './tooltip.config';
import type { TooltipProviderProps } from './tooltip.types';

defineOptions({ name: 'CckTooltipProvider' });

// Unset, a prop takes the value of the provider above it, then the app-wide `tooltip` key, then the built-in default.
const props = withDefaults(defineProps<TooltipProviderProps>(), {
  delayDuration: undefined,
  skipDelayDuration: undefined,
  disableHoverableContent: undefined,
  disableClosingTrigger: undefined,
  disabled: undefined,
});
defineSlots<{
  /**
   * The tooltips that take the defaults and the delay group of the provider. The provider renders no element around
   * them. When not set, the provider has no effect.
   *
   * @example
   * <TooltipProvider :delay-duration="300">
   *   <TooltipRoot>...</TooltipRoot>
   *   <TooltipRoot>...</TooltipRoot>
   * </TooltipProvider>
   *
   * @cckSemantic none
   * @cckParity Not available in every framework.
   */
  default?(): unknown;
}>();

const parent = inject(TOOLTIP_PROVIDER_KEY, undefined);
// The keys of the Tooltip config this provider sets; the tooltips below read them as the nearest provider.
const own = (): TooltipConfig => ({
  delayDuration: props.delayDuration,
  skipDelayDuration: props.skipDelayDuration,
  disableHoverableContent: props.disableHoverableContent,
});
const config = useTooltipConfig(own);
provideTooltipConfig(own);

// A new group when the window changes: the old one's open and close facts do not carry over.
const group = computed(() => createTooltipGroup({ skipDelayDuration: config.value.skipDelayDuration }));
provide(TOOLTIP_PROVIDER_KEY, {
  disableClosingTrigger: computed(() => props.disableClosingTrigger ?? parent?.disableClosingTrigger.value),
  disabled: computed(() => props.disabled ?? parent?.disabled.value),
  group,
});
</script>

<template>
  <slot />
</template>
