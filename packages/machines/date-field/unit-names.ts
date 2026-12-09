import type { EditableUnit } from './segmented-field.types';

const cache = new Map<string, Intl.DisplayNames>();

/**
 * The name of a unit in a locale (`Intl.DisplayNames`, type `dateTimeField`): `year` in `en-US`, the Persian word
 * in `fa-IR`. It is the default of the `labels` of a field; one call site, so the helper can move to the cdk
 * i18n module.
 *
 * @param unit - The unit.
 * @param locale - A BCP 47 tag.
 * @returns The name, or the unit key when the platform has none.
 */
export function getUnitName(unit: EditableUnit, locale: string): string {
  let names = cache.get(locale);
  if (names === undefined) {
    names = new Intl.DisplayNames(locale, { type: 'dateTimeField' });
    cache.set(locale, names);
  }
  return names.of(unit) ?? unit;
}
