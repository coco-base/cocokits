'use client';

import { useMemo, type ReactElement } from 'react';
import { createTooltipGroup } from '@cocokits/machines/tooltip';
import { TooltipProviderLevel, useTooltipConfig } from './tooltip-config';
import { TooltipProviderContext, type TooltipProviderContextValue } from './tooltip-provider-context';
import type { TooltipPart, TooltipProviderProps } from './tooltip.types';

function TooltipProviderImpl({
  delayDuration,
  skipDelayDuration,
  disableHoverableContent,
  children,
}: TooltipProviderProps): ReactElement {
  // The window of this group: its own prop, else the Provider above, else the app-wide config, else 300.
  const { skipDelayDuration: skip } = useTooltipConfig({ skipDelayDuration });
  // A new group when the window changes: the old one's open and close facts do not carry over.
  const group = useMemo(() => createTooltipGroup({ skipDelayDuration: skip }), [skip]);
  const value = useMemo<TooltipProviderContextValue>(() => ({ group }), [group]);
  return (
    <TooltipProviderContext.Provider value={value}>
      <TooltipProviderLevel
        delayDuration={delayDuration}
        skipDelayDuration={skipDelayDuration}
        disableHoverableContent={disableHoverableContent}
      >
        {children}
      </TooltipProviderLevel>
    </TooltipProviderContext.Provider>
  );
}

/**
 * Holds the delay group and the defaults of the tooltips inside it. It renders no element. Wrap the page or a
 * toolbar in it once.
 *
 * After a tooltip of the group shows, the next hover in the group shows without delay. This goes on for
 * `skipDelayDuration` after the last tooltip hides.
 *
 * It is optional: a tooltip outside any Provider takes the app-wide `tooltip` config or the built-in defaults, and has
 * no group. A Provider inside another Provider makes its own group and takes each prop it leaves out from the outer
 * one.
 *
 * @example
 * <Tooltip.Provider delayDuration={400}>
 *   <Tooltip.Root>...</Tooltip.Root>
 * </Tooltip.Provider>
 * @cckPart provider
 * @cckSemantic none
 * @cckParity Not available in every framework.
 * @param props - The Provider props.
 * @returns The children inside the provider.
 */
export const TooltipProvider: TooltipPart<TooltipProviderProps> = Object.assign(TooltipProviderImpl, {
  displayName: 'Tooltip.Provider',
});
