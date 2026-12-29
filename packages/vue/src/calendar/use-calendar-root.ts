import { computed, h, mergeProps, provide, useAttrs, type ComputedRef, type VNode } from 'vue';
import { calendarAnatomy, type CalendarSelection, type CalendarView } from '@cocokits/machines/calendar';
import { useThemeAttrs } from '@cocokits/vue-core';
import { focusTabStop } from '../internal/calendar-focus-stop';
import { isEmptyContent } from '../internal/own-content';
import { liveElementRef } from '../internal/live-element';
import CalendarAnnouncement from './internal/CalendarAnnouncement.vue';
import CalendarDefaultLayout from './internal/CalendarDefaultLayout.vue';
import { CALENDAR_KEY } from './calendar.context';
import { priorityOf, toCalendarVueProps } from './calendar-vue-props';
import { useCalendarFocus } from './use-calendar-focus';
import { useCalendarModel, type CalendarModelProps } from './use-calendar-model';
import type { ComponentPublicInstance } from 'vue';

/** What a root template needs. */
export interface CalendarRoot {
  /** The attributes of the root element: theme, the author's attrs, the machine props and the focus handlers. */
  readonly bound: ComputedRef<Record<string, unknown>>;
  /** The attributes that win over an `asChild` child. */
  readonly priority: ComputedRef<string[]>;
  /** The slot props: the facts of the calendar. */
  readonly state: ComputedRef<{ view: CalendarView; disabled: boolean; readonly: boolean }>;
  /** The content of an `asChild` child: its own, else the default layout, then the live text. */
  readonly content: (own: VNode[] | undefined) => VNode[];
  /** Follows the element of the root; give it to the `ref` of the primitive. */
  readonly follow: (instance: unknown) => void;
  /** The element of the root, `null` before it mounted. */
  readonly element: () => HTMLElement | null;
  /** Moves the focus to the cell that holds the focus stop. */
  readonly focus: (options?: FocusOptions) => void;
}

/**
 * Everything a root does: it runs the model, provides the context to the parts and returns what the template binds.
 *
 * @internal
 * @param selection - One day or a range.
 * @param props - The props of the root.
 * @returns What the template needs.
 */
export function useCalendarRoot(selection: CalendarSelection, props: CalendarModelProps): CalendarRoot {
  const attrs = useAttrs();
  const model = useCalendarModel(selection, props);
  const themeAttrs = useThemeAttrs(calendarAnatomy);
  const live = liveElementRef();
  const disabled = computed(() => props.disabled === true);
  const readonly = computed(() => props.readonly === true);
  provide(CALENDAR_KEY, { parts: model.parts, view: model.view, disabled, readonly });

  const focus = useCalendarFocus(
    () => live.element.value,
    model.focusKey,
    () => props.autoFocus === true,
  );
  const bound = computed(() =>
    mergeProps(themeAttrs.value.root, attrs, toCalendarVueProps(model.parts.value.root), {
      onFocusin: focus.onFocusin,
      onFocusout: focus.onFocusout,
    }),
  );
  return {
    bound,
    priority: computed(() => priorityOf(bound.value)),
    state: computed(() => ({ view: model.view.value, disabled: disabled.value, readonly: readonly.value })),
    content: (own) => [...(isEmptyContent(own) ? [h(CalendarDefaultLayout)] : (own ?? [])), h(CalendarAnnouncement)],
    follow: (instance) => {
      live.follow(instance as ComponentPublicInstance | null);
    },
    element: () => live.element.value,
    focus: (options) => {
      focusTabStop(live.element.value, (stop) => {
        stop.focus(options);
      });
    },
  };
}
