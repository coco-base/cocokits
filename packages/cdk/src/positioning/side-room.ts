import { detectOverflow } from '@floating-ui/dom';
import type { DetectOverflowOptions, Middleware, Placement } from '@floating-ui/dom';

/** Whether a placement is on the left or the right of the anchor. */
export const isHorizontal = (placement: Placement): boolean =>
  placement.startsWith('left') || placement.startsWith('right');

/**
 * Moves the content below the anchor when neither the left nor the right side has room for its width. The flip that
 * follows moves it above when below has no room. It does nothing for a content that you want above or below.
 *
 * @param detect - The options of the collision check.
 * @param below - The placement below the anchor, with the alignment of the content.
 */
export function sideRoomMiddleware(detect: DetectOverflowOptions, below: Placement): Middleware {
  return {
    name: 'cckSideRoom',
    async fn(state) {
      const { placement, initialPlacement, x, rects } = state;
      if (placement !== initialPlacement || !isHorizontal(placement)) return {};
      const overflow = await detectOverflow(state, detect);
      const [side, opposite] = placement.startsWith('left')
        ? (['left', 'right'] as const)
        : (['right', 'left'] as const);
      // On the opposite side the content is mirrored about the middle of the anchor.
      const mirrored = 2 * rects.reference.x + rects.reference.width - rects.floating.width - x;
      const fits = overflow[side] <= 0 || overflow[opposite] + Math.abs(x - mirrored) <= 0;
      return fits ? {} : { reset: { placement: below } };
    },
  };
}
