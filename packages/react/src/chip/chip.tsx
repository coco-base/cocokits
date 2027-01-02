'use client';

import { isValidElement, useContext, useId, useRef, type KeyboardEvent, type ReactElement, type Ref } from 'react';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  chipAnatomy,
  getChipFocusAfterRemove,
  getChipPlace,
  getChipProps,
  type ChipPlace,
} from '@cocokits/machines/chip';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { ChipListContext } from '../internal/chip-list-context';
import { useControllableState } from '../internal/use-controllable-state';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useChipConfig } from './chip-config';
import type { ChipChangeDetails, ChipProps, ChipRenderProps } from './chip.types';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['data-disabled'];

/**
 * Moves the focus when a chip that is not in a ChipList leaves the page while focus is inside it. Focus inside is
 * tracked with `focusin` and `focusout`, since removing a focused node fires no reliable `focusout`. The place is
 * recorded on `focusin` and by `recordPlace`, so it is current when the author removes the chip.
 */
function useFocusAfterLeave(root: { readonly current: HTMLElement | null }): () => void {
  const inList = useContext(ChipListContext) !== null;
  const place = useRef<ChipPlace | null>(null);
  useIsomorphicLayoutEffect(() => {
    const element = root.current;
    if (inList || !element) return undefined;
    let inside = false;
    const onFocusIn = (): void => {
      inside = true;
      place.current = getChipPlace(element);
    };
    const onFocusOut = (event: FocusEvent): void => {
      if (event.relatedTarget instanceof Node) {
        if (!element.contains(event.relatedTarget)) inside = false;
        return;
      }
      // Focus went nowhere: the chip is still in the page and holds no focus, or it is leaving with it.
      queueMicrotask(() => {
        if (element.isConnected && !element.contains(element.ownerDocument.activeElement)) inside = false;
      });
    };
    element.addEventListener('focusin', onFocusIn);
    element.addEventListener('focusout', onFocusOut);
    return () => {
      element.removeEventListener('focusin', onFocusIn);
      element.removeEventListener('focusout', onFocusOut);
      const left = place.current;
      if (!inside || !left) return;
      // The cleanup runs before the node is detached, so the target is found once the commit has finished.
      queueMicrotask(() => {
        if (!element.isConnected) moveFocusInFrame(getChipFocusAfterRemove(left));
      });
    };
  }, [inList, root]);
  return () => {
    if (root.current) place.current = getChipPlace(root.current);
  };
}

function ChipImpl({
  removable = false,
  disabled = false,
  onRemove,
  selected: selectedProp,
  defaultSelected,
  onSelectedChange,
  removeLabel,
  labels,
  id,
  render,
  children,
  ref,
  ...rest
}: ChipProps): ReactElement {
  const generatedId = useId();
  const themeAttrs = useThemeAttrs(chipAnatomy);
  const config = useChipConfig({ labels });
  // A chip written in a Chip list reports to the list, and the list disables it with itself.
  const link = useContext(ChipListContext);
  const rootElement = useRef<HTMLElement | null>(null);
  const [selected, setSelected, setSelectedQuietly] = useControllableState<boolean | undefined, ChipChangeDetails>({
    value: selectedProp,
    defaultValue: defaultSelected,
    onChange: (next, details) => {
      if (next === undefined) return;
      onSelectedChange?.(next, details);
      if (rootElement.current) link?.toggle(rootElement.current, details.event);
    },
    name: '<Chip selected>',
  });
  // The list owns the selected state. The parent can answer a press with a list that does not have the change, and the
  // `selected` prop of this chip then stays the same. The answer can even be the value the list had before, so the chip
  // reads the list after each of its own renders.
  const getSelected = link?.getSelected;
  const selectable = selected !== undefined;
  useIsomorphicLayoutEffect(() => {
    if (!selectable || !rootElement.current) return;
    const listed = getSelected?.(rootElement.current);
    if (listed !== undefined) setSelectedQuietly(listed);
  });
  const onChipsChange = link?.onChipsChange;
  useIsomorphicLayoutEffect(() => {
    onChipsChange?.();
    return onChipsChange;
  }, [onChipsChange]);
  const parts = getChipProps({
    id: id ?? generatedId,
    removable,
    disabled: disabled || link?.disabled === true,
    selected,
    removeLabel,
    removeText: config.labels.remove,
  });
  const iconName = usePartIcon(chipAnatomy, 'remove', undefined, parts.remove !== null);
  const checkName = usePartIcon(chipAnatomy, 'check', undefined, parts.check !== null);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const recordPlace = useFocusAfterLeave(rootElement);
  const rootRef = useMergedRef<HTMLElement>(ref, elementRef, rootElement);
  const root = mergeProps(
    {
      ...themeAttrs.root,
      ...toReactProps(parts.root),
      ref: rootRef,
      onKeyDown: link
        ? (event: KeyboardEvent<HTMLElement>) => {
            link.keyDown(event.currentTarget, event);
          }
        : undefined,
      children: (
        <>
          {parts.check && (
            <span {...themeAttrs.check} {...toReactProps(parts.check)}>
              {checkName !== undefined && <SvgIcon iconName={checkName} />}
            </span>
          )}
          {selected === undefined ? (
            <span {...themeAttrs.contentWrapper} {...toReactProps(parts.contentWrapper)}>
              {children}
            </span>
          ) : (
            <button
              {...themeAttrs.contentWrapper}
              {...toReactProps(parts.contentWrapper)}
              onClick={(event) => {
                setSelected(!selected, { reason: 'user', event: event.nativeEvent });
              }}
            >
              {children}
            </button>
          )}
          {parts.remove && (
            <button
              {...themeAttrs.remove}
              {...toReactProps(parts.remove)}
              onClick={() => {
                recordPlace();
                onRemove?.();
                if (rootElement.current) link?.remove(rootElement.current);
              }}
            >
              {iconName !== undefined && <SvgIcon iconName={iconName} />}
            </button>
          )}
        </>
      ),
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as ChipRenderProps;
  return renderContainerRoot<ChipRenderProps, undefined>(render, root, undefined);
}

/** The {@link Chip} component and its `displayName`. */
interface ChipComponent {
  (props: ChipProps): ReactElement;
  displayName: string;
}

/**
 * A short value, such as a tag, a filter or a choice. It renders a `<div>` that holds a `<span>` with the content
 * and, with `removable`, a `<button type="button">` that asks to remove the chip. A disabled chip renders no
 * remove button.
 *
 * The remove button is named "Remove" and the text of the chip, for example "Remove Pizza". `removeLabel` replaces
 * the whole name. It draws an icon with `SvgIcon`: the icon the theme names in `components.chip.icons`, else the default
 * `close`. A theme icon must be registered, for example with `IconProvider`.
 *
 * Set `selected` or `defaultSelected` to make the chip selectable. The content then is a toggle
 * `<button type="button">` with `aria-pressed` and `data-selected`. A check part shows while the chip is selected,
 * with the theme icon `components.chip.icons.check` (default `check`). The remove button is a sibling of the
 * toggle, never inside it.
 *
 * The chip does not remove itself. Handle `onRemove` and drop the value from your data.
 * When you remove a chip that holds the focus, the focus moves to a neighbor chip. It never drops to the page body.
 *
 * @example
 * <Chip removable onRemove={() => undefined}>
 *   Pizza
 * </Chip>
 * @cckPart root
 * @cckPart contentWrapper
 * @cckPart check
 * @cckPart remove
 * @param props - The Chip props.
 * @returns The rendered chip.
 */
export const Chip: ChipComponent = Object.assign(ChipImpl, { displayName: 'Chip' });
