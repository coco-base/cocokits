'use client';

import { isValidElement, useEffect, useRef, type ReactElement, type Ref } from 'react';
import { getTabNavProps, tabNavAnatomy } from '@cocokits/machines/tab-nav';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { mergeProps, withoutEmptyName, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { TabNavPanelProps, TabNavPart, TabNavRenderProps, TabNavState } from './tab-nav.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the panel; a consumer value can never replace them (`aria-labelledby` may be replaced). */
const RESERVED = ['role', 'tabIndex'];

function TabNavPanelImpl({ id, hasActiveLink = true, render, ref, children, ...rest }: TabNavPanelProps): ReactElement {
  const themeAttrs = useThemeAttrs(tabNavAnatomy).panel;
  const panel = getTabNavProps({ panelId: id }).panel({ id, hasActiveLink });
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const panelRef = useRef<HTMLElement>(null);
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, panelRef);
  const ours = { ...themeAttrs, ...toReactProps(panel), ref: mergedRef };
  const props = mergeProps(ours, { ...withoutEmptyName(withoutReserved(rest, RESERVED)), children });
  const labelledBy = props['aria-labelledby'];

  // After mount: the label must point at an element, or the author forgot `hasActiveLink`. An id counts only in its own
  // document or shadow root.
  useEffect(() => {
    if (!isDevelopment() || typeof labelledBy !== 'string') return;
    const root = panelRef.current?.getRootNode() ?? document;
    const scope = 'getElementById' in root ? (root as Document | ShadowRoot) : document;
    if (!labelledBy.split(/\s+/).every((target) => scope.getElementById(target) !== null)) {
      console.warn(
        `CocoKits: <TabNav.Panel id="${id}"> is labelled by "${labelledBy}", which matches no element. ` +
          'Set hasActiveLink={false} while no link is active, or give the active link that id.',
      );
    }
  }, [id, labelledBy]);

  return renderElement<TabNavRenderProps, TabNavState>(render, 'div', props as unknown as TabNavRenderProps, {
    panelMode: true,
  });
}

/**
 * The panel that the links of a `TabNav.Root` with `tabPanel` drive, most often around the outlet of the router. It
 * renders a `<div role="tabpanel" tabindex="0">` and can sit anywhere in the page.
 *
 * While `hasActiveLink` is `true`, the active link names it with `aria-labelledby="<id>-tab"`. An
 * `aria-labelledby` you pass wins. Native `div` props pass through, and `ref` reaches the element.
 *
 * @example
 * <TabNav.Panel id="project-panel">The page of the active link.</TabNav.Panel>
 * @cckPart panel
 * @param props - The Panel props.
 * @returns The rendered element.
 */
export const TabNavPanel: TabNavPart<TabNavPanelProps> = Object.assign(TabNavPanelImpl, {
  displayName: 'TabNav.Panel',
});
