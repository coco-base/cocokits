'use client';

import { isValidElement, useMemo, type ReactElement, type ReactNode, type Ref } from 'react';
import { calendarAnatomy, type CalendarSelection } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/react-core';
import { focusTabStop } from '../internal/calendar-tab-stop';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { OwnedStateContext } from '../internal/owned-state';
import { renderElement } from '../internal/render-element';
import { useControlHandle } from '../internal/use-control-handle';
import { useMergedRef } from '../internal/use-merged-ref';
import { CalendarAnnouncement } from './calendar-announcement';
import { CalendarContext, type CalendarContextValue } from './calendar-context';
import { CalendarDefaultLayout } from './calendar-default-layout';
import { useCalendarFocus } from './calendar-focus';
import { toCalendarReactProps } from './calendar-react-props';
import type { CalendarRootBaseProps } from './calendar-root.types';
import type { CalendarRenderProps, CalendarState } from './calendar.types';
import { useCalendarModel, type CalendarModelProps } from './use-calendar-model';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the calendar; a consumer value can never replace them. */
const RESERVED = ['role', 'data-view', 'data-disabled', 'data-readonly', 'data-range'];

/** What both roots read: the shared props and the value props of their kind. */
export type CalendarRootInput = Omit<CalendarRootBaseProps, 'children'> &
  CalendarModelProps & { readonly children?: ReactNode | undefined };

/**
 * Everything a root does: it runs the model, provides the context and renders the element with the default layout
 * or the author's parts, then the live text.
 *
 * @param selection - One day or a range.
 * @param input - The props of the root.
 * @returns The rendered root inside the provider.
 */
export function useCalendarRoot(selection: CalendarSelection, input: CalendarRootInput): ReactElement {
  const { children, render, ref, autoFocus = false, ...modelProps } = input;
  const model = useCalendarModel(selection, modelProps);
  const focus = useCalendarFocus(model.focusKey, autoFocus);
  const themeAttrs = useThemeAttrs(calendarAnatomy).root;
  const { parts, view, disabled, readOnly, element } = model;
  const context = useMemo<CalendarContextValue>(
    () => ({ parts, view, disabled, readOnly }),
    [parts, view, disabled, readOnly],
  );

  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const handleRef = useControlHandle<HTMLElement>({
    focus: (options) => {
      focusTabStop(focus.rootRef.current, (stop) => {
        stop.focus(options);
      });
    },
  });
  const mergedRef = useMergedRef<HTMLElement>(
    useMergedRef<HTMLElement>(focus.rootRef, handleRef, undefined),
    ref,
    elementRef,
  );
  const ours = {
    ...themeAttrs,
    ...toCalendarReactProps(parts.root),
    onFocus: focus.onFocus,
    onBlur: focus.onBlur,
    ref: mergedRef,
  };
  const content = (
    <>
      {hasContent(children) ? children : <CalendarDefaultLayout />}
      <CalendarAnnouncement />
    </>
  );
  const props = mergeProps(ours, {
    ...withoutReserved(element, RESERVED),
    children: content,
  }) as unknown as CalendarRenderProps;
  const state: CalendarState = { view, disabled, readOnly };
  return (
    <CalendarContext value={context}>
      <OwnedStateContext value={false}>
        {renderElement<CalendarRenderProps, CalendarState>(render, 'div', props, state)}
      </OwnedStateContext>
    </CalendarContext>
  );
}
