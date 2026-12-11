import type { Component } from 'vue';
import type { PaginatorButtonProps } from '@cocokits/machines/paginator';
import type { AsTag } from '@cocokits/vue-core';
import { buttonPartKind, typedForKind } from '../internal/button-part';

/** The names of the attrs of a control or an item that win over the own props of an `asChild` child. */
export const PAGINATOR_BUTTON_PRIORITY_ATTRS = [
  'type',
  'aria-label',
  'aria-disabled',
  'aria-current',
  'tabindex',
  'data-disabled',
  'data-current',
];

/**
 * The attrs of a control or an item from the machine props, as Vue writes them: `tabindex` in lower case, and
 * `type` only on the native button.
 *
 * @internal
 * @param machine - The props of the machine for the part.
 * @param as - The `as` prop of the part.
 * @param asChild - The `asChild` prop of the part.
 * @returns The attrs to merge onto the part.
 */
export function paginatorButtonAttrs(
  machine: PaginatorButtonProps,
  as: AsTag | Component | undefined,
  asChild: boolean | undefined,
): Record<string, unknown> {
  const { tabIndex, ...rest } = typedForKind(buttonPartKind(as, asChild), machine) as Record<string, unknown> & {
    tabIndex?: unknown;
  };
  return { ...rest, tabindex: tabIndex };
}
