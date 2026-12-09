import { Directive, computed, forwardRef, inject, input } from '@angular/core';
import { provideThemeOptions } from '@cocokits/angular-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CckChipListTheme } from './chip-list-theme';

type ChipOptions = CocokitsThemeConfig['components']['chip'];

/** The `size` values of the cocokits theme. */
export type CckChipSize = ChipOptions['size']['values'][number];

/**
 * The cocokits theme options of the Chip. It sits on the same element as the base component (`cck-chip`) and
 * provides the value to it; the base renders the `data-size` attribute on the root. The option resolves in order:
 * the input, then the `size` of the `cck-chip-list` it is written in, then the `provideCckTheme` override, then the
 * config default; `null` removes the attribute. A chip the list draws keeps the default size and the list sets its
 * height. The remove button draws the icon the theme names in
 * `components.chip.icons.remove`. The theme needs `provideCckTheme`; without it no theme attribute renders.
 *
 * @example
 * <cck-chip size="lg" removable (removed)="remove('Pizza')">Pizza</cck-chip>
 * @cckPart root
 */
@Directive({
  selector: 'cck-chip',
  host: {
    '[attr.size]': 'null',
  },
  providers: [
    provideThemeOptions(
      'chip',
      forwardRef(() => CckChipTheme),
      (theme: CckChipTheme) => ({ size: theme._size }),
    ),
  ],
})
export class CckChipTheme {
  /**
   * Height of the chip.
   */
  readonly size = input<CckChipSize | null>();
  private readonly list = inject(CckChipListTheme, { optional: true });
  /** The size of the chip: its own, else the one of the list it is written in. @internal */
  readonly _size = computed(() => resolveInheritedValue(this.size(), this.list?._size()));
}
