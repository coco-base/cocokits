'use client';

import { createContext, type Context } from 'react';

/**
 * Tells the CocoKits component directly inside that the component around it keeps its value. The inner one then keeps
 * no second state, because the two could show different values, see the option `owned` of `useControllableState`.
 *
 * A component that reads it sets it back to `false` for children that can hold a component of the author. Internal: not
 * public API.
 */
export const OwnedStateContext: Context<boolean> = createContext(false);
