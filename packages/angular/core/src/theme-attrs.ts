import { ElementRef, computed, inject, type Signal } from '@angular/core';
import {
  resolveItemThemeAttrs,
  resolveThemeAttrs,
  type ThemeAttrs,
  type ThemeAttrsByPart,
  type ThemeConfig,
  type ThemeOptionValues,
} from '@cocokits/shared';
import { bindAttrs } from './attrs';
import {
  CCK_INNER_THEME_OPTIONS,
  CCK_THEME,
  CCK_THEME_OPTIONS,
  type CckInnerThemeOptions,
  type CckThemeOptions,
} from './theme-provider';

/** `Node.ELEMENT_NODE`, as a number so the module needs no `Node` global (server rendering). */
const ELEMENT_NODE = 1;

const NO_THEME: ThemeConfig = { name: '', components: {} };

/** The own option values of a component: its theme directive's values over the inner values of the nearest host that names it. */
function ownOptionValues(
  block: string,
  themeOptions: CckThemeOptions | null,
  inner: CckInnerThemeOptions | null,
): ThemeOptionValues {
  const values: Record<string, string | boolean | null | undefined> = {};
  let level = inner;
  while (level && !(block in level.values)) level = level.parent;
  for (const [optionName, value] of Object.entries(level?.values[block] ?? {})) values[optionName] = value();
  if (themeOptions?.componentName === block) {
    for (const [optionName, value] of Object.entries(themeOptions.values)) {
      const own = value();
      if (own !== undefined) values[optionName] = own;
    }
  }
  return values;
}

/** The return value of {@link themeAttrs}. */
export type ThemeAttrsSignal<A extends { readonly parts: object }> = Signal<ThemeAttrsByPart<A>>;

/**
 * Resolves the theme `data-*` attributes of every part of a component. Call it once, in an
 * injection context. Without a provided theme every record is empty. The theme directive's input
 * signals are read inside the returned signal, so a change of an input updates the attributes.
 *
 * The `root` part is the host element, so its record is applied to the host (with
 * `Renderer2`, in an effect). A root that renders no element (its host is a comment, as with `<ng-container>`)
 * has no attributes to carry, so its record is not applied. The other parts are bound by the template with
 * `[cckAttrs]`.
 *
 * The own directive's option value wins, then the value a themed host gave with `provideInnerThemeOptions`, then
 * the theme provider's override, then the theme's default.
 *
 * @param anatomy - The component anatomy; its block names the component in the `ThemeConfig` and
 *   its parts are the parts resolved.
 * @returns The attribute record of each part, as a signal.
 */
export function themeAttrs<A extends { readonly block: string; readonly parts: { readonly root: unknown } }>(
  anatomy: A,
): ThemeAttrsSignal<A> {
  const themeState = inject(CCK_THEME, { optional: true });
  const themeOptions = inject(CCK_THEME_OPTIONS, { optional: true });
  const inner = inject(CCK_INNER_THEME_OPTIONS, { optional: true });
  const attrs = computed<ThemeAttrsByPart<A>>(() =>
    resolveThemeAttrs(
      themeState?.themeConfig ?? NO_THEME,
      anatomy,
      ownOptionValues(anatomy.block, themeOptions, inner),
      themeState?.overrides[anatomy.block],
    ),
  );

  const host = inject<ElementRef<Node>>(ElementRef).nativeElement;
  if (host.nodeType === ELEMENT_NODE) bindAttrs(host as Element, () => attrs().root);
  return attrs;
}

/**
 * Resolves the theme `data-*` attributes of one item part, such as a day of a calendar, from the option values an
 * item config function returned. Call it once, in an injection context, and call the returned function where the
 * item's attributes are read (a computed or a template), so a signal it reads updates the item. A value the theme
 * does not list for the option is dropped, so the next level applies, and one `CocoKits:` error per value is logged
 * in development. Without a provided theme the record is empty.
 *
 * @param anatomy - The component anatomy; its block names the component in the `ThemeConfig`.
 * @returns A function from the item part and the option values of the item (for example `{ dayTone: 'holiday' }`) to the attribute record.
 * @internal
 */
export function itemThemeAttrs<A extends { readonly block: string; readonly parts: object }>(
  anatomy: A,
): (partName: keyof A['parts'] & string, itemValues: ThemeOptionValues) => ThemeAttrs {
  const themeState = inject(CCK_THEME, { optional: true });
  const themeOptions = inject(CCK_THEME_OPTIONS, { optional: true });
  const inner = inject(CCK_INNER_THEME_OPTIONS, { optional: true });
  const reported = new Set<string>();
  const report = (optionName: string, value: string | boolean): void => {
    const key = `${optionName}:${String(value)}`;
    if (reported.has(key)) return;
    reported.add(key);
    if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
    console.error(
      `CocoKits: the theme does not list "${String(value)}" for the option "${optionName}" of ${anatomy.block}. The value is ignored.`,
    );
  };
  return (partName, itemValues) =>
    resolveItemThemeAttrs(
      themeState?.themeConfig ?? NO_THEME,
      anatomy,
      partName,
      itemValues,
      ownOptionValues(anatomy.block, themeOptions, inner),
      themeState?.overrides[anatomy.block],
      report,
    );
}
