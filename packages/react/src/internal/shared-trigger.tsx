'use client';

import { createContext, useContext, type Context, type ReactElement, type ReactNode } from 'react';

/** The id a Tooltip.Trigger wrote on its element; `undefined` outside one. Internal: not public API. */
export const TooltipTriggerIdContext: Context<string | undefined> = createContext<string | undefined>(undefined);

/** `true` inside an overlay trigger (Menu, sub-menu, Popover or Dialog). Internal: not public API. */
export const OverlayTriggerContext: Context<boolean> = createContext(false);

/**
 * Marks the element of an overlay trigger, so a Tooltip.Trigger on the same element leaves `data-state` and `id` to it.
 *
 * @param props - The element to mark.
 * @param props.children - The rendered element of the overlay trigger.
 * @returns The element inside the mark.
 */
export function OverlayTriggerScope({ children }: { readonly children: ReactNode }): ReactElement {
  return <OverlayTriggerContext value>{children}</OverlayTriggerContext>;
}

/**
 * The props of an overlay trigger without the `id` that a Tooltip.Trigger around it wrote, so the overlay keeps its
 * own id. An `id` the author wrote stays.
 *
 * @param props - The props the overlay trigger received.
 * @returns The same props, or a copy with no `id` when the tooltip wrote it.
 */
export function useWithoutTooltipId<P extends { readonly id?: string | undefined }>(props: P): P {
  const tooltipId = useContext(TooltipTriggerIdContext);
  return tooltipId !== undefined && props.id === tooltipId ? { ...props, id: undefined } : props;
}
