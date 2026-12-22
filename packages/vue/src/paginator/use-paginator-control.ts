import { computed, h, mergeProps, useAttrs, type Component, type ComputedRef, type VNode } from 'vue';
import { paginatorAnatomy, type PaginatorControl } from '@cocokits/machines/paginator';
import { useThemeAttrs, type AsTag } from '@cocokits/vue-core';
import { partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { PAGINATOR_BUTTON_PRIORITY_ATTRS, paginatorButtonAttrs } from './paginator-button';
import { usePaginatorContext } from './paginator.context';

/** What the template of First, Previous, Next and Last binds. */
export interface PaginatorControlPart {
  /** The attrs to bind to the `Primitive`. */
  readonly bound: ComputedRef<Record<string, unknown>>;
  /** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
  readonly merges: ComputedRef<boolean>;
  /** The content of the part: the author's, else its icon. With `asChild` the child's own children. */
  readonly content: (own: VNode[] | undefined) => VNode[];
  /** The names of the attrs that win over the own props of an `asChild` child. */
  readonly priorityAttrs: readonly string[];
}

/**
 * The shared body of the First, Previous, Next and Last parts, which only name their control. Call it in `setup` with
 * `inheritAttrs: false`.
 *
 * @internal
 * @param control - The control of the part.
 * @param props - The `as` and `asChild` props of the part.
 * @returns The values the template binds.
 */
export function usePaginatorControl(
  control: PaginatorControl,
  props: { readonly as?: AsTag | Component | undefined; readonly asChild?: boolean | undefined },
): PaginatorControlPart {
  const ctx = usePaginatorContext(`Paginator${control.charAt(0).toUpperCase()}${control.slice(1)}`);
  const themeAttrs = useThemeAttrs(paginatorAnatomy);
  const attrs = useAttrs();
  const iconName = usePartIcon(paginatorAnatomy.block, control);
  const bound = computed(() =>
    mergeProps(
      themeAttrs.value[control],
      attrs,
      paginatorButtonAttrs(ctx.view.value.parts.control(control), props.as, props.asChild),
      {
        onClick: (event: MouseEvent) => {
          if (event.defaultPrevented) return;
          ctx.press(control);
        },
      },
    ),
  );
  const merges = computed(() => props.asChild === true || props.as === 'template');
  const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
  return { bound, merges, content, priorityAttrs: PAGINATOR_BUTTON_PRIORITY_ATTRS };
}
