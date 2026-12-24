import { inject, type Injector, type Provider } from '@angular/core';
import { CCK_INNER_THEME_OPTIONS, themeAttrs, type ThemeAttrsSignal } from '@cocokits/angular-core';
import { dialogAnatomy } from '@cocokits/machines/dialog';

/** The inner theme option levels that a dialog written in a template provides on its own root. */
const rootThemeOptions = new WeakSet<object>();

/**
 * The theme attributes of the Dialog root. Call it once, in the root's injection context. It remembers the option
 * level that the root's own element provides, so that {@link serviceThemeOptions} can skip it.
 * @internal
 */
export function dialogThemeAttrs(): ThemeAttrsSignal<typeof dialogAnatomy> {
  const own = inject(CCK_INNER_THEME_OPTIONS, { optional: true, self: true });
  if (own) rootThemeOptions.add(own);
  return themeAttrs(dialogAnatomy);
}

/**
 * The providers that give a dialog the service opens its theme option level.
 * @internal
 */
export function serviceThemeOptions(outer: Injector): Provider[] {
  // The options of a template dialog belong to that dialog only: a dialog the service opens reads only the theme
  // options given to service dialogs.
  const nearest = outer.get(CCK_INNER_THEME_OPTIONS, null);
  let level = nearest;
  while (level && (rootThemeOptions.has(level) || !(dialogAnatomy.block in level.values))) level = level.parent;
  return level === nearest ? [] : [{ provide: CCK_INNER_THEME_OPTIONS, useValue: level }];
}
