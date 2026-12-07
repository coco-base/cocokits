import { Directive, computed, inject, input, type Signal } from '@angular/core';
import { themeAttrs, injectComponentConfig } from '@cocokits/angular-core';
import {
  BREADCRUMB_LABELS,
  breadcrumbAnatomy,
  getBreadcrumbProps,
  type BreadcrumbLabels,
  type BreadcrumbParts,
} from '@cocokits/machines/breadcrumb';
import { CCK_BREADCRUMB_CONFIG } from './breadcrumb-config';

/**
 * The root of a Breadcrumb, on a native `<nav>`: a navigation landmark with a name. Write the list, the items, the links, the current page, the separators and the ellipsis yourself.
 *
 * @remarks The `nav` is named "Breadcrumb" unless you set `aria-label` or `aria-labelledby`. When a page has more than one Breadcrumb, name each of them.
 *
 * @example
 * <nav cckBreadcrumb aria-label="Folder path">
 *   <ol cckBreadcrumbList>
 *     <li cckBreadcrumbItem><a cckBreadcrumbLink href="/">Home</a></li>
 *     <li cckBreadcrumbSeparator></li>
 *     <li cckBreadcrumbItem><cck-breadcrumb-ellipsis></cck-breadcrumb-ellipsis></li>
 *     <li cckBreadcrumbSeparator></li>
 *     <li cckBreadcrumbItem><cck-breadcrumb-page>Orders</cck-breadcrumb-page></li>
 *   </ol>
 * </nav>
 * @cckPart root
 * @cckSlot default - The `<ol cckBreadcrumbList>`. When not set, the landmark is empty.
 */
@Directive({
  selector: 'nav[cckBreadcrumb]',
  exportAs: 'cckBreadcrumb',
  host: {
    '[class]': '_parts().root.class',
    '[attr.aria-label]': '_parts().root["aria-label"] ?? null',
    '[attr.aria-labelledby]': '_parts().root["aria-labelledby"] ?? null',
    '[attr.labels]': 'null',
  },
})
export class CckBreadcrumb {
  /**
   * The accessible name of the landmark, as `aria-label`. An empty text counts as not set.
   * @cckSemantic breadcrumb.ariaLabel
   * @defaultValue The root label of the config, "Breadcrumb"
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The id of the element that names the landmark, as `aria-labelledby`. It replaces the default name. When not set,
   * `aria-label` or the root label of the config names the landmark.
   * @cckSemantic breadcrumb.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * The texts of this Breadcrumb. Set only the ones you change; the others come from the config.
   * @cckSemantic breadcrumb.labels
   * @defaultValue The config, then { root: 'Breadcrumb' }
   */
  readonly labels = input<Partial<BreadcrumbLabels> | undefined>(undefined);

  /** The theme attributes of every part; the root's are applied to the host. @internal */
  readonly _theme = themeAttrs(breadcrumbAnatomy);

  private readonly config = injectComponentConfig(
    'breadcrumb',
    CCK_BREADCRUMB_CONFIG,
    { labels: BREADCRUMB_LABELS },
    () => ({
      labels: this.labels(),
    }),
  );

  /** The props of every part. @internal */
  readonly _parts: Signal<BreadcrumbParts> = computed(() =>
    getBreadcrumbProps({
      ariaLabel: this.ariaLabel(),
      ariaLabelledBy: this.ariaLabelledBy(),
      labels: { ...BREADCRUMB_LABELS, ...this.config().labels },
    }),
  );
}

/**
 * Finds the Breadcrumb a part sits in.
 *
 * @param selector - The selector of the calling part, for the error message.
 * @returns The Breadcrumb.
 * @internal
 */
export function injectCckBreadcrumb(selector: string): CckBreadcrumb {
  const root = inject(CckBreadcrumb, { optional: true });
  if (!root) throw new Error(`CocoKits: ${selector} must be placed inside a nav[cckBreadcrumb].`);
  return root;
}
