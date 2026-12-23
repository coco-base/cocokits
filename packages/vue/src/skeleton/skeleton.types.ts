/**
 * A placeholder with the shape of content that is still loading: a line of text, a block or a circle. It renders one
 * empty `<span>` that is hidden from assistive technology (`aria-hidden="true"`), with no role and no tab stop.
 *
 * @remarks The element is always a `span`: there is no `as`, no `asChild`, no slot and no prop of its own. Native
 * attributes fall through to the `span` and the author's `class` is added to the fixed class. An `aria-hidden` the
 * author writes is replaced by `"true"`. The size is the author's own `class` or `style` with a width and a height.
 *
 * Mark the container that loads with `aria-busy="true"`, and add one `role="status"` text for the region when the
 * user waits for the result.
 *
 * @example
 * <section :aria-busy="loading" aria-label="Order">
 *   <Skeleton v-if="loading" class="line" />
 *   <p v-else>{{ order.title }}</p>
 * </section>
 *
 * @cckPart root
 */
export type SkeletonProps = Readonly<Record<string, never>>;
