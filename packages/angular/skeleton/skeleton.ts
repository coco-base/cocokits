import { Directive } from '@angular/core';
import { themeAttrs } from '@cocokits/angular-core';
import { getSkeletonProps, skeletonAnatomy } from '@cocokits/machines/skeleton';

/**
 * A grey placeholder with the shape of content that is still loading: a line of text, a block or a circle. It is
 * one empty element with no role, and it is hidden from assistive technology (`aria-hidden="true"`).
 *
 * The app shows Skeletons while it loads and the real content after; the Skeleton has no state of its own. Size it
 * with your own class that sets `width` and `height`. The directive owns `aria-hidden`: a value you write is replaced
 * by `"true"`.
 *
 * To tell users that a region loads, put `aria-busy="true"` on the container, and one `role="status"` text for the
 * whole region, never one per Skeleton.
 *
 * @example
 * <section aria-busy="true" aria-label="Order">
 *   <cck-skeleton class="title" />
 *   <cck-skeleton class="line" />
 * </section>
 * @cckPart root
 */
@Directive({
  selector: 'cck-skeleton',
  exportAs: 'cckSkeleton',
  host: {
    '[class]': 'parts.root.class',
    '[attr.aria-hidden]': 'parts.root["aria-hidden"]',
  },
})
export class CckSkeleton {
  protected readonly parts = getSkeletonProps();

  constructor() {
    themeAttrs(skeletonAnatomy); // applies the root part's theme attributes to the host
  }
}
