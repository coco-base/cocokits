import { inject } from 'vue';
import { resolveItemThemeAttrs, type ThemeAttrs, type ThemeConfig, type ThemeOptionValues } from '@cocokits/shared';
import { isDevelopment } from './dev';
import { THEME_KEY, THEME_OPTIONS_KEY } from './theme-context';

const NO_THEME: ThemeConfig = { name: '', components: {} };

/**
 * Makes the function that resolves the theme `data-*` attributes of one item part (one day of a calendar, say) from
 * the option values an item config function returned. A value the theme does not list renders nothing, and in
 * development logs one `CocoKits:` error per option and value. Call it in `setup`; call the result in the render.
 *
 * @internal
 * @param anatomy - The component anatomy; its block names the component in the `ThemeConfig`.
 * @returns A function from a part name and the item's option values to the part's attributes; `{}` without a
 *   provider.
 */
export function useItemThemeAttrs<A extends { readonly block: string; readonly parts: object }>(
  anatomy: A,
): (partName: keyof A['parts'] & string, itemValues: ThemeOptionValues) => ThemeAttrs {
  const theme = inject(THEME_KEY, undefined);
  const themeOptions = inject(THEME_OPTIONS_KEY, undefined);
  const reported = new Set<string>();
  const report = (optionName: string, value: string | boolean): void => {
    const id = `${optionName}:${String(value)}`;
    if (!isDevelopment() || reported.has(id)) return;
    reported.add(id);
    console.error(
      `CocoKits: the theme does not list the value "${String(value)}" of the option "${optionName}" of ${anatomy.block}.`,
    );
  };
  return (partName, itemValues) => {
    const state = theme?.();
    const own = themeOptions?.();
    return resolveItemThemeAttrs(
      state?.themeConfig ?? NO_THEME,
      anatomy,
      partName,
      itemValues,
      own?.componentName === anatomy.block ? own.options : undefined,
      state?.overrides[anatomy.block],
      report,
    );
  };
}
