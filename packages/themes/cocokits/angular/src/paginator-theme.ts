import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { CCK_THEME, provideInnerThemeOptions, provideThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type PaginatorOptions = CocokitsThemeConfig['components']['paginator'];

/** The `size` values of the cocokits theme. */
export type CckPaginatorSize = PaginatorOptions['size']['values'][number];

/**
 * The cocokits theme option of the Paginator. It sits on the same element as the base component (`cck-paginator`)
 * and provides the value to it; the base renders `data-size` on the root, and the theme sizes the controls and the
 * items from it. The page-size Select takes the same size. The size resolves in order: the input, then the
 * `provideCckTheme` override, then the config default; `null` removes the attribute. The theme needs
 * `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-paginator [length]="237" [pageSizeOptions]="[10, 25, 50]" size="md" />
 * @cckPart root
 */
@Directive({
  selector: 'cck-paginator',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'paginator',
      forwardRef(() => CckPaginatorTheme),
      (theme: CckPaginatorTheme) => ({ size: theme.size }),
    ),
    // The Select sits in the template of the base component, which has no `CckSelectTheme`: it takes its size here.
    provideInnerThemeOptions(() => ({ select: { size: inject(CckPaginatorTheme)._selectSize } })),
  ],
})
export class CckPaginatorTheme {
  /**
   * Size of the controls and the items, and of the page-size Select.
   */
  readonly size = input<CckPaginatorSize | null>();
  private readonly theme = inject(CCK_THEME, { optional: true });
  /** The size the Select follows: the paginator's own, with the same fallbacks, so the Select never shows its own default. @internal */
  readonly _selectSize = computed(() => {
    const own = this.size();
    if (own !== undefined) return own;
    const override = this.theme?.overrides.paginator?.size;
    if (override !== undefined) return override as CckPaginatorSize | null;
    const option = this.theme?.themeConfig.components.paginator.size;
    return (option as { readonly default?: CckPaginatorSize } | undefined)?.default;
  });
}
