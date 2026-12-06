'use client';

import { createContext, type Context } from 'react';
import type { TooltipGroup } from '@cocokits/machines/tooltip';

/** What a `Tooltip.Provider` gives the tooltips inside it: its delay group. The delays come from the config. */
export interface TooltipProviderContextValue {
  /** The delay group: it shortens the delay after a tooltip of the group opened or closed. */
  readonly group: TooltipGroup;
}

/** The context of the Provider; `null` outside one, where there is no group. */
export const TooltipProviderContext: Context<TooltipProviderContextValue | null> =
  createContext<TooltipProviderContextValue | null>(null);
