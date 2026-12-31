import type { Middleware } from '@floating-ui/dom';

const WIDTH = 'var(--anchor-width)';
const HEIGHT = 'var(--anchor-height)';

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
  clear(style, 'max-width', WIDTH);
  clear(style, 'max-height', HEIGHT);
  if (width || height) style.removeProperty('box-sizing');
}

/**
 * Makes the content as wide as the anchor on the `top` and `bottom` sides, and as high as it on `left` and `right`.
 * The lower and the upper limit are the same, so no other size rule changes the result. It runs first, so the other
 * middlewares measure the final size, and it measures again only when it wrote something new.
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
        write(style, `max-${axis}`, value),
        clear(style, `min-${other}`, otherValue),
        clear(style, `max-${other}`, otherValue),
      ];
      return changed.includes(true) ? { reset: { rects: true } } : {};
    },
  };
}
