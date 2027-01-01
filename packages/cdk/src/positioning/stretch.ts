import type { Middleware } from '@floating-ui/dom';

const WIDTH = 'var(--anchor-width)';
const HEIGHT = 'var(--anchor-height)';
/** The width a content needs: text wraps, and what cannot wrap keeps its width. */
const NEED = 'min-content';

/** Writes one style; says whether it changed. */
function write(style: CSSStyleDeclaration, name: string, value: string): boolean {
  if (style.getPropertyValue(name) === value) return false;
  style.setProperty(name, value);
  return true;
}

/** Removes one style when it is the value that {@link stretchMiddleware} wrote; says whether it did. */
function clear(style: CSSStyleDeclaration, name: string, value: string): boolean {
  if (style.getPropertyValue(name) !== value) return false;
  style.removeProperty(name);
  return true;
}

/** Removes the size of an earlier `stretch` from the content. A size that somebody else wrote stays. */
export function clearStretch({ style }: HTMLElement): void {
  const width = clear(style, 'min-width', WIDTH);
  const height = clear(style, 'min-height', HEIGHT);
  clear(style, 'width', NEED);
  if (width || height) style.removeProperty('box-sizing');
}

/**
 * Makes the content as wide as the anchor on the `top` and `bottom` sides, and as high as it on `left` and `right`.
 * A content that needs more stays larger: its text wraps, but nothing is squeezed or cut. The largest size belongs to
 * the CSS, as with every alignment. It runs first, so the other middlewares measure the final size, and it measures
 * again only when it wrote something new.
 */
export function stretchMiddleware(): Middleware {
  return {
    name: 'cckStretch',
    fn({ placement, rects, elements }) {
      const style = elements.floating.style;
      const horizontal = placement.startsWith('left') || placement.startsWith('right');
      const [axis, other] = horizontal ? ['height', 'width'] : ['width', 'height'];
      const [value, otherValue] = horizontal ? [HEIGHT, WIDTH] : [WIDTH, HEIGHT];
      const changed = [
        write(style, `--anchor-${axis}`, `${String(Math.round(rects.reference[axis as 'width' | 'height']))}px`),
        write(style, 'box-sizing', 'border-box'),
        write(style, `min-${axis}`, value),
        clear(style, `min-${other}`, otherValue),
        horizontal ? clear(style, 'width', NEED) : write(style, 'width', NEED),
      ];
      return changed.includes(true) ? { reset: { rects: true } } : {};
    },
  };
}
