'use client';

import { createContext, type Context } from 'react';

/**
 * Tells a Chip that a ChipList renders it. Such a chip never moves focus when it leaves: the list owns the target.
 * Internal: not public API.
 */
export const ChipListContext: Context<boolean> = createContext(false);
