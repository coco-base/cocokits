import type { Placement } from '@floating-ui/dom';

/**
 * The side of the anchor the content sits on. The sides are physical: they stay the same in a right-to-left app.
 *
 * @cckValue top - The popup opens above the anchor.
 * @cckValue bottom - The popup opens below the anchor.
 * @cckValue left - The popup opens to the left of the anchor.
 * @cckValue right - The popup opens to the right of the anchor.
 */
export type OverlaySide = 'top' | 'bottom' | 'left' | 'right';

/**
 * How the content lines up along the edge of the anchor. It moves the popup, not the text in it.
 *
 * @cckValue start - The popup lines up with the start edge of the anchor, or with its top edge on the left and right sides.
 * @cckValue center - The middle of the popup is at the middle of the anchor.
 * @cckValue end - The popup lines up with the end edge of the anchor, or with its bottom edge on the left and right sides.
 * @cckValue stretch - The popup is as wide as the anchor, or as high as it on the left and right sides. It is larger when its content needs more space.
 */
export type OverlayAlign = 'start' | 'center' | 'end' | 'stretch';

/**
 * An anchor that is not an element: any object that can measure itself.
 * Use it to place an overlay at a point, such as the pointer.
 * The position comes from the box that `getBoundingClientRect` returns.
 */
export interface OverlayVirtualAnchor {
  /** Returns the box of the anchor in viewport pixels. It is called again whenever the position is computed. */
  readonly getBoundingClientRect: () => {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    readonly left: number;
  };
  /** An element whose scrolling ancestors the position follows. When not set, the position follows no scrolling ancestor. */
  readonly contextElement?: Element;
}

/** A distance from the viewport edges, in px: one number for all four edges, or an object for single physical edges. Edges that you leave out are `0`. */
export type OverlayCollisionPadding = number | Partial<Record<'top' | 'right' | 'bottom' | 'left', number>>;

/**
 * How the content stays in view along the edge of the anchor.
 *
 * @cckValue partial - Keeps the content in view only while the anchor is at least partly in view.
 * @cckValue always - Keeps the content in view in every case.
 */
export type OverlaySticky = 'partial' | 'always';

/**
 * Turns a side and an alignment into a placement string such as `top` or `left-end`. It is a pure function.
 *
 * @remarks
 * The side is physical. The alignment stays logical: Floating UI mirrors it for `top` and `bottom` from the direction
 * of the content, which inherits `dir` from the portal host. `stretch` starts at the start edge. A content
 * that is as long as the anchor lines up with both edges, and a longer one goes past the end edge.
 *
 * @param side - The side.
 * @param align - The alignment.
 * @returns The placement string.
 * @example
 * toFloatingPlacement('left', 'center'); // 'left'
 * toFloatingPlacement('bottom', 'end'); // 'bottom-end'
 */
export function toFloatingPlacement(side: OverlaySide, align: OverlayAlign): Placement {
  if (align === 'center') return side;
  return `${side}-${align === 'stretch' ? 'start' : align}`;
}

/** @internal The inverse of {@link toFloatingPlacement}: the side and alignment of a resolved placement. `stretch` stays. */
export function fromFloatingPlacement(
  placement: Placement,
  wanted: OverlayAlign,
): { side: OverlaySide; align: OverlayAlign } {
  const [side, alignment = 'center'] = placement.split('-') as [OverlaySide, ('start' | 'end')?];
  return { side, align: wanted === 'stretch' ? 'stretch' : alignment };
}
