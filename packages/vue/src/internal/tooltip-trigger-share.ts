import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue';

/** Gives the generated `id` of the Tooltip trigger that is the nearest one around. */
const TOOLTIP_TRIGGER_ID_KEY: InjectionKey<() => string | undefined> = Symbol('cck-tooltip-trigger-id');

/**
 * A Tooltip trigger offers the `id` it generated to the parts inside it. A Tooltip trigger that merges onto an overlay
 * trigger (`asChild`) puts that `id` on it, and the overlay trigger must not take it for one the author wrote.
 *
 * @internal
 * @param generatedId - Reads the `id` the Tooltip trigger generated.
 */
export function provideTooltipTriggerId(generatedId: () => string | undefined): void {
  provide(TOOLTIP_TRIGGER_ID_KEY, generatedId);
}

/**
 * The `id` the author gave an overlay trigger (Menu, sub-menu, Popover, Dialog), without the one a Tooltip trigger
 * around it merged onto it: the overlay's own `id` stays, so the content is labelled by it and the open fill shows.
 *
 * @internal
 * @param attrs - The attrs of the trigger.
 * @returns The author's `id`, or `undefined`.
 */
export function useAuthoredTriggerId(attrs: Readonly<Record<string, unknown>>): ComputedRef<string | undefined> {
  const tooltipId = inject(TOOLTIP_TRIGGER_ID_KEY, undefined);
  return computed(() => {
    const { id } = attrs;
    return typeof id === 'string' && id !== tooltipId?.() ? id : undefined;
  });
}

/**
 * Whether a trigger is also an overlay trigger: an overlay trigger around it (`asChild`) merged its popup attributes
 * onto it. A Tooltip trigger then leaves `data-state` to the overlay.
 *
 * @internal
 * @param attrs - The attrs of the Tooltip trigger.
 * @returns Whether the attrs hold the popup attributes of an overlay trigger.
 */
export function isOverlayTrigger(attrs: Readonly<Record<string, unknown>>): boolean {
  return 'aria-haspopup' in attrs && 'aria-expanded' in attrs;
}
