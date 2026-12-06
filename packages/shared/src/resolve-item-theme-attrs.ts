import { resolveThemeAttrs } from './resolve-theme-attrs';
import type { ThemeAttrs, ThemeOptionValues } from './resolve-theme-attrs';
import type { ThemeConfig, ThemeOption } from './theme-config';

/**
 * Resolves the theme attributes of one item part (for example one day of a calendar). Per option the value is:
 * `itemValues`, then `ownValues`, then `overrideValues`, then the config default. A value of `itemValues` that the
 * option does not list is dropped, so the next level applies, and is reported once per call. Pure: no input is mutated.
 *
 * @param themeConfig - The theme's options and defaults.
 * @param anatomy - The component anatomy; its block names the component in `themeConfig`.
 * @param partName - The item part to resolve.
 * @param itemValues - Option values given by an item config function; `undefined` defers.
 * @param ownValues - The component's own option values.
 * @param overrideValues - Option values from the nearest theme provider.
 * @param reportUnknownValue - Called with the option name and the value for each dropped value.
 * @returns The `data-*` attributes of the part; `{}` when the component or the option is not in the theme.
 */
export function resolveItemThemeAttrs<A extends { readonly block: string; readonly parts: object }>(
  themeConfig: ThemeConfig,
  anatomy: A,
  partName: keyof A['parts'] & string,
  itemValues: ThemeOptionValues,
  ownValues: ThemeOptionValues = {},
  overrideValues: ThemeOptionValues = {},
  reportUnknownValue?: (optionName: string, value: string | boolean) => void,
): ThemeAttrs {
  const component = themeConfig.components[anatomy.block] ?? {};
  const accepted: Record<string, string | boolean | null> = {};
  for (const [optionName, itemValue] of Object.entries(itemValues)) {
    if (itemValue === undefined) continue;
    const option = component[optionName] as ThemeOption | undefined;
    if (optionName === 'icons' || option === undefined || !(option.partNames ?? ['root']).includes(partName)) continue;
    if (itemValue === null || option.values.includes(itemValue)) accepted[optionName] = itemValue;
    else reportUnknownValue?.(optionName, itemValue);
  }
  const attrs = resolveThemeAttrs(themeConfig, anatomy, { ...ownValues, ...accepted }, overrideValues);
  return (attrs as Readonly<Record<string, ThemeAttrs>>)[partName] ?? {};
}
