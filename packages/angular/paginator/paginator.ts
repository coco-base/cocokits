import {
  Component,
  ViewEncapsulation,
  booleanAttribute,
  computed,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';
import { CckAttrs, injectComponentConfig, injectLocale, injectPartIconName, themeAttrs } from '@cocokits/angular-core';
import { CckSelect, CckSelectOption, type CckSelectChange } from '@cocokits/angular/select';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { formatNumber } from '@cocokits/cdk/i18n';
import {
  getDisplayedPageSizeOptions,
  getPageCount,
  getPageIndexAfterPageSizeChange,
  getPageItems,
  getPageTarget,
  getPageWindowStart,
  getPaginatorProps,
  getRangeDetails,
  paginatorAnatomy,
  resolvePageSize,
  type PaginatorControl,
  type PaginatorLabels,
} from '@cocokits/machines/paginator';
import { CCK_PAGINATOR_CONFIG, PAGINATOR_DEFAULTS } from './paginator-config';

/** A boolean attribute that stays `undefined` while it is not written, so the config can answer. */
const optionalBoolean = (value: unknown): boolean | undefined => (value == null ? undefined : booleanAttribute(value));
const optionalNumber = (value: unknown): number | undefined => (value == null ? undefined : numberAttribute(value));

/**
 * A paginator: it moves through a long list in pages. It draws a page-size Select, a range label such as
 * "1–10 of 237", and a navigation with the previous and next buttons. The parts and their order are fixed; four
 * inputs add or remove parts.
 *
 * `pageIndex` is the 0-based current page, `pageSize` is the items per page and `length` is the count of all items.
 * `pageIndex` and `pageSize` are models: use `[(pageIndex)]` and `[(pageSize)]` to read and change them. They change
 * only when the user presses a button or picks a size; a value you write changes nothing else and emits nothing. When
 * the user picks a new size, `pageSizeChange` fires first, then `pageIndexChange` when the page moved to keep the
 * first shown item on screen.
 *
 * @remarks The texts and the defaults come from the Paginator config (`provideCckPaginatorConfig()` or the
 * `paginator` key of `provideCckConfig()`). Numbers are written in the `locale` of `provideCckConfig()`, else
 * `LOCALE_ID`. A `pageIndex` beyond the last page is kept as given; next and last cannot move. The four controls draw
 * the icons your theme names in `components.paginator.icons`, else `chevrons-left`, `chevron-left`, `chevron-right`
 * and `chevrons-right`. Give each paginator on a page its own name with `labels.controls`.
 *
 * @example
 * <cck-paginator [length]="237" [(pageIndex)]="page" [(pageSize)]="size" [pageSizeOptions]="[10, 25, 50]" />
 * <!-- In the class: page = signal(0); size = signal(10); -->
 * @example
 * <cck-paginator [length]="240" [(pageIndex)]="page" [pageSize]="10" hidePageSize hideRangeLabel showPageLinks />
 * <!-- In the class: page = signal(0); -->
 * @cckPart root
 * @cckPart pageSizeLabel
 * @cckPart pageSize
 * @cckPart rangeLabel
 * @cckPart controls
 * @cckPart first
 * @cckPart previous
 * @cckPart list
 * @cckPart item
 * @cckPart ellipsis
 * @cckPart next
 * @cckPart last
 * @cckNoSlot
 */
@Component({
  selector: 'cck-paginator',
  exportAs: 'cckPaginator',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckSelect, CckSelectOption, CckSvgIcon],
  host: {
    '[class]': '_parts().root.class',
    '[attr.data-disabled]': '_parts().root["data-disabled"]',
    '[attr.pageindex]': 'null',
    '[attr.pagesize]': 'null',
    '[attr.length]': 'null',
    '[attr.pagesizeoptions]': 'null',
    '[attr.siblingcount]': 'null',
    '[attr.showedges]': 'null',
    '[attr.disabled]': 'null',
    '[attr.labels]': 'null',
    '[attr.hidepagesize]': 'null',
    '[attr.hiderangelabel]': 'null',
    '[attr.showfirstlastbuttons]': 'null',
    '[attr.showpagelinks]': 'null',
  },
  template: `
    @if (!_config().hidePageSize) {
      <span
        [class]="_parts().pageSizeLabel.class"
        [attr.aria-hidden]="_parts().pageSizeLabel['aria-hidden']"
        [cckAttrs]="_theme().pageSizeLabel"
        >{{ _labels().pageSize }}</span
      >
      <div [class]="_parts().pageSize.class" [cckAttrs]="_theme().pageSize">
        @if (_sizeOptions().length > 1) {
          <cck-select
            [aria-label]="_labels().pageSize"
            [value]="_size()"
            [disabled]="disabled()"
            (selectionChange)="_onSizeChange($event)"
          >
            @for (option of _sizeOptions(); track option) {
              <cck-select-option [value]="option">{{ _format()(option) }}</cck-select-option>
            }
          </cck-select>
        } @else {
          {{ _format()(_size()) }}
        }
      </div>
    }
    @if (!_config().hideRangeLabel) {
      <div
        [class]="_parts().rangeLabel.class"
        [attr.role]="_parts().rangeLabel.role"
        [attr.aria-live]="_parts().rangeLabel['aria-live']"
        [attr.aria-atomic]="_parts().rangeLabel['aria-atomic']"
        [cckAttrs]="_theme().rangeLabel"
      >
        {{ _rangeText() }}
      </div>
    }
    <nav
      [class]="_parts().controls().class"
      [attr.aria-label]="_parts().controls()['aria-label']"
      [cckAttrs]="_theme().controls"
    >
      @if (_config().showFirstLastButtons) {
        <button
          [class]="_parts().control('first').class"
          [attr.type]="_parts().control('first').type"
          [attr.aria-label]="_parts().control('first')['aria-label']"
          [attr.aria-disabled]="_parts().control('first')['aria-disabled']"
          [attr.tabindex]="_parts().control('first').tabIndex"
          [attr.data-disabled]="_parts().control('first')['data-disabled']"
          [cckAttrs]="_theme().first"
          (click)="_press('first')"
        >
          <cck-svg-icon [iconName]="_firstIcon()" />
        </button>
      }
      <button
        [class]="_parts().control('previous').class"
        [attr.type]="_parts().control('previous').type"
        [attr.aria-label]="_parts().control('previous')['aria-label']"
        [attr.aria-disabled]="_parts().control('previous')['aria-disabled']"
        [attr.tabindex]="_parts().control('previous').tabIndex"
        [attr.data-disabled]="_parts().control('previous')['data-disabled']"
        [cckAttrs]="_theme().previous"
        (click)="_press('previous')"
      >
        <cck-svg-icon [iconName]="_previousIcon()" />
      </button>
      @if (_config().showPageLinks) {
        <div [class]="_parts().list.class" [cckAttrs]="_theme().list">
          @for (entry of _items(); track entry.key) {
            @if (entry.type === 'page') {
              <button
                [class]="entry.props.class"
                [attr.type]="entry.props.type"
                [attr.aria-label]="entry.props['aria-label']"
                [attr.aria-current]="entry.props['aria-current']"
                [attr.aria-disabled]="entry.props['aria-disabled']"
                [attr.tabindex]="entry.props.tabIndex"
                [attr.data-current]="entry.props['data-current']"
                [attr.data-disabled]="entry.props['data-disabled']"
                [cckAttrs]="_theme().item"
                (click)="_press(entry.pageIndex)"
              >
                {{ _format()(entry.pageIndex + 1) }}
              </button>
            } @else {
              <span
                [class]="_parts().ellipsis.class"
                [attr.aria-hidden]="_parts().ellipsis['aria-hidden']"
                [cckAttrs]="_theme().ellipsis"
                >…</span
              >
            }
          }
        </div>
      }
      <button
        [class]="_parts().control('next').class"
        [attr.type]="_parts().control('next').type"
        [attr.aria-label]="_parts().control('next')['aria-label']"
        [attr.aria-disabled]="_parts().control('next')['aria-disabled']"
        [attr.tabindex]="_parts().control('next').tabIndex"
        [attr.data-disabled]="_parts().control('next')['data-disabled']"
        [cckAttrs]="_theme().next"
        (click)="_press('next')"
      >
        <cck-svg-icon [iconName]="_nextIcon()" />
      </button>
      @if (_config().showFirstLastButtons) {
        <button
          [class]="_parts().control('last').class"
          [attr.type]="_parts().control('last').type"
          [attr.aria-label]="_parts().control('last')['aria-label']"
          [attr.aria-disabled]="_parts().control('last')['aria-disabled']"
          [attr.tabindex]="_parts().control('last').tabIndex"
          [attr.data-disabled]="_parts().control('last')['data-disabled']"
          [cckAttrs]="_theme().last"
          (click)="_press('last')"
        >
          <cck-svg-icon [iconName]="_lastIcon()" />
        </button>
      }
    </nav>
  `,
})
export class CckPaginator {
  /**
   * The current page, starting at 0. Use `[(pageIndex)]` to read and change it.
   * @remarks It changes only when the user presses a button or an item, or picks a page size that moves the page. A value you write is kept as given: a page beyond the last one is not clamped.
   * @cckSemantic paginator.pageIndex
   * @defaultValue 0
   */
  readonly pageIndex = model(0);

  /**
   * The items per page. Use `[(pageSize)]` to read and change it. It changes only when the user picks a size.
   * @remarks A form reset keeps the size. When not set, the size follows the config and `pageSizeOptions` until the user picks one.
   * @cckSemantic paginator.pageSize
   * @cckDefaultDiffers The default comes from the Paginator config, then the first of `pageSizeOptions`, else 50.
   * @defaultValue 50
   */
  readonly pageSize = model<number | undefined>(undefined);

  /**
   * The count of all items.
   * @cckSemantic paginator.length
   * @defaultValue 0
   */
  readonly length = input(0, { transform: numberAttribute });

  /**
   * The sizes the page-size Select offers, sorted. The current size is added when it is missing. With fewer than two
   * sizes, the size is shown as plain text.
   * @cckSemantic paginator.pageSizeOptions
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue []
   */
  readonly pageSizeOptions = input<readonly number[] | undefined>(undefined);

  /**
   * Sizes the window of page items: it holds `2 * siblingCount + 1` pages. `siblingCount` is a whole number, 0 or more; with `0` the window holds one page.
   * @remarks On the first draw the window is centered on the current page, so `siblingCount` pages sit on each side. Then
   * it stays still while the current page is one of its pages. A press on a visible page does not move the items.
   * @cckSemantic paginator.siblingCount
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue 2
   */
  readonly siblingCount = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * Whether the first and the last page are always shown, with an ellipsis where pages are skipped.
   * @cckSemantic paginator.showEdges
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue false
   */
  readonly showEdges = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * Whether the paginator is disabled: every button and item, the current one too, and the Select.
   * @remarks The root gets `data-disabled`.
   * @cckSemantic paginator.disabled
   * @defaultValue false
   */
  readonly disabled = input(false, { transform: booleanAttribute });

  /**
   * The texts. Give the keys you want to change; the others keep their defaults from the config. When not set, the texts of the config are used.
   * @cckSemantic paginator.labels
   * @cckDefaultDiffers The default texts belong to the Paginator config.
   */
  readonly labels = input<Partial<PaginatorLabels> | undefined>(undefined);

  /**
   * Whether the page-size label and the Select are left out.
   * @cckSemantic none
   * @cckParity Only this framework has this member; the same layout is made by which parts you write in the other frameworks.
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue false
   */
  readonly hidePageSize = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * Whether the range label is left out.
   * @cckSemantic none
   * @cckParity Only this framework has this member; the same layout is made by which parts you write in the other frameworks.
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue false
   */
  readonly hideRangeLabel = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * Whether the first-page and last-page buttons are drawn.
   * @cckSemantic none
   * @cckParity Only this framework has this member; the same layout is made by which parts you write in the other frameworks.
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue false
   */
  readonly showFirstLastButtons = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /**
   * Whether the numbered page items are drawn.
   * @cckSemantic none
   * @cckParity Only this framework has this member; the same layout is made by which parts you write in the other frameworks.
   * @cckDefaultDiffers The default belongs to the Paginator config.
   * @defaultValue false
   */
  readonly showPageLinks = input<boolean | undefined, unknown>(undefined, { transform: optionalBoolean });

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(paginatorAnatomy);

  /** The merged config: instance, provider, app-wide, default. @internal */
  readonly _config = injectComponentConfig('paginator', CCK_PAGINATOR_CONFIG, PAGINATOR_DEFAULTS, () => ({
    pageSizeOptions: this.pageSizeOptions(),
    siblingCount: this.siblingCount(),
    showEdges: this.showEdges(),
    labels: this.labels(),
    hidePageSize: this.hidePageSize(),
    hideRangeLabel: this.hideRangeLabel(),
    showFirstLastButtons: this.showFirstLastButtons(),
    showPageLinks: this.showPageLinks(),
  }));

  private readonly locale = injectLocale();
  /** The theme's icon when registered, else the default. @internal */
  readonly _firstIcon = injectPartIconName(paginatorAnatomy.block, 'first');
  /** @internal */
  readonly _previousIcon = injectPartIconName(paginatorAnatomy.block, 'previous');
  /** @internal */
  readonly _nextIcon = injectPartIconName(paginatorAnatomy.block, 'next');
  /** @internal */
  readonly _lastIcon = injectPartIconName(paginatorAnatomy.block, 'last');

  /** @internal */
  readonly _labels = computed(() => this._config().labels);
  /** Writes a number in the locale of the app. @internal */
  readonly _format = computed(() => {
    const locale = this.locale();
    return (value: number): string => formatNumber(value, locale);
  });
  /** The page size: the instance, the config, the first option, else 50. @internal */
  readonly _size = computed(() =>
    resolvePageSize(this.pageSize(), this._config().pageSize, this._config().pageSizeOptions),
  );
  /** @internal */
  readonly _sizeOptions = computed(() => getDisplayedPageSizeOptions(this._config().pageSizeOptions, this._size()));
  private readonly index = computed(() => Math.max(Math.floor(this.pageIndex()), 0));
  private readonly pageCount = computed(() => getPageCount(this.length(), this._size()));

  /** @internal */
  readonly _parts = computed(() =>
    getPaginatorProps({
      pageIndex: this.index(),
      pageCount: this.pageCount(),
      disabled: this.disabled(),
      labels: this._labels(),
      format: this._format(),
    }),
  );

  /** @internal */
  readonly _rangeText = computed(() =>
    this._labels().range(getRangeDetails(this.index(), this._size(), this.length(), this._format())),
  );

  /** The first page of the window the last press led to; none on the first draw. @internal */
  private readonly windowStart = signal<number | undefined>(undefined);

  /** The first page of the window to draw: the remembered one while it draws the current page. @internal */
  private readonly drawnStart = computed(() =>
    getPageWindowStart(
      this.index(),
      this.pageCount(),
      this._config().siblingCount,
      this._config().showEdges,
      this.windowStart(),
    ),
  );

  /** The page items with the props of the page ones. @internal */
  readonly _items = computed(() => {
    const parts = this._parts();
    return getPageItems(
      this.index(),
      this.pageCount(),
      this._config().siblingCount,
      this._config().showEdges,
      this.drawnStart(),
    ).map((item, position) =>
      item.type === 'page'
        ? {
            type: 'page' as const,
            key: `page-${String(item.pageIndex)}`,
            pageIndex: item.pageIndex,
            props: parts.item(item.pageIndex),
          }
        : { type: 'ellipsis' as const, key: `ellipsis-${String(position)}` },
    );
  });

  /** Remembers the window that draws `pageIndex` of `pageCount`, starting from the window drawn now. */
  private remember(pageIndex: number, pageCount: number): void {
    const { siblingCount, showEdges } = this._config();
    this.windowStart.set(getPageWindowStart(pageIndex, pageCount, siblingCount, showEdges, this.drawnStart()));
  }

  /**
   * Goes to the page of a control or an item. A disabled paginator, a control that cannot move and the current item do
   * nothing. @internal
   */
  _press(target: PaginatorControl | number): void {
    if (this.disabled()) return;
    const next = getPageTarget(target, this.index(), this.pageCount());
    if (next === null) return;
    this.remember(next, this.pageCount());
    this.pageIndex.set(next);
  }

  /** The user picked a size: emit `pageSize`, then `pageIndex` when it moved. @internal */
  _onSizeChange({ source, value, reason }: CckSelectChange<number>): void {
    // A form reset wrote the mount value to the Select; the size is no form value, so the Select shows it again.
    if (reason === 'form-reset') source.value.set(this._size());
    if (reason !== 'user' || value === null || value === this._size()) return;
    const previous = this._size();
    const index = getPageIndexAfterPageSizeChange(this.index(), previous, value);
    this.remember(index, getPageCount(this.length(), value));
    this.pageSize.set(value);
    if (index !== this.pageIndex()) this.pageIndex.set(index);
  }
}
