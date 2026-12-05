'use client';

import { useCallback, useContext } from 'react';
import { resolveItemThemeAttrs, type ThemeAttrs, type ThemeConfig, type ThemeOptionValues } from '@cocokits/shared';
import { ThemeContext, ThemeOptionsContext } from './theme-context';

declare const process: { readonly env: { readonly NODE_ENV?: string } };

const NO_THEME: ThemeConfig = { name: '', components: {} };

/** The values already reported, so one undeclared value logs one error however often it renders. */
const reported = new Set<string>();

/** Whether development-only checks run; the `process.env.NODE_ENV` form is the one bundlers replace. */
function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

/**
 * Resolves the theme attributes of one item part, such as one day of a calendar, from the option values an item
 * config function returned. A value that the theme does not declare renders nothing and logs one `CocoKits:` error in
 * development. Without a theme, nothing renders.
 *
 * @internal
 * @param anatomy - The component anatomy; its block names the component in the `ThemeConfig`.
 * @returns A function of the item part name and the item's option values that gives the part's `data-*` attributes.
 */
export function useItemThemeAttrs<A extends { readonly block: string; readonly parts: object }>(
  anatomy: A,
): (partName: keyof A['parts'] & string, itemValues: ThemeOptionValues) => ThemeAttrs {
  const theme = useContext(ThemeContext);
  const themeOptions = useContext(ThemeOptionsContext);
  const ownValues = themeOptions?.componentName === anatomy.block ? themeOptions.options : undefined;
  const overrides = theme?.overrides[anatomy.block];
  const themeConfig = theme?.themeConfig ?? NO_THEME;
  return useCallback(
    (partName, itemValues) =>
      resolveItemThemeAttrs(themeConfig, anatomy, partName, itemValues, ownValues, overrides, (option, value) => {
        const key = `${anatomy.block}.${option}=${String(value)}`;
        if (!isDevelopment() || reported.has(key)) return;
        reported.add(key);
        console.error(
          `CocoKits: the theme declares no value "${String(value)}" for the option "${option}" of ${anatomy.block}. ` +
            'Return a declared value from the item config.',
        );
      }),
    [themeConfig, anatomy, ownValues, overrides],
  );
}
