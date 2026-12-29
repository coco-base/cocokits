'use client';

import { createContext, useContext, type Context } from 'react';

/** Hears that the user picked the value a calendar holds already. The calendar itself reports nothing for it. */
export type PickedAgainHandler = (event: Event) => void;

/** What a picker gives the calendar inside it; `null` for a calendar on its own. Internal: not public API. */
export const PickedAgainContext: Context<PickedAgainHandler | null> = createContext<PickedAgainHandler | null>(null);

/**
 * Reads the handler of the picker around a calendar.
 *
 * @returns The handler, or `null` for a calendar on its own.
 */
export function usePickedAgain(): PickedAgainHandler | null {
  return useContext(PickedAgainContext);
}
