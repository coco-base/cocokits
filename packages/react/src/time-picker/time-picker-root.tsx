'use client';

import { isValidElement, useCallback, useEffect, useRef, useState, type ReactElement, type Ref } from 'react';
import { deepActiveElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import { TIME_FIELD_DEFAULT_LABELS, getTimeFieldUnits } from '@cocokits/machines/time-field';
import {
  createTimePickerState,
  getTimePickerProps,
  timePickerAnatomy,
  transitionTimePicker,
  type TimePickerEvent,
  type TimePickerParts,
  type TimePickerProps,
  type TimePickerState,
  type TimePickerTransition,
} from '@cocokits/machines/time-picker';
import { useLocale, useThemeAttrs } from '@cocokits/react-core';
import { uncancelable } from '../internal/cancelable-change-details';
import { isDevelopment } from '../internal/dev';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { SEGMENTED_FIELD_RESERVED, useSegmentedField } from '../internal/segmented-field';
import { useTimeFieldConfig } from '../internal/time-field-config';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useLockableOpen } from '../internal/use-lockable-open';
import { useMergedRef } from '../internal/use-merged-ref';
import { TimePickerContent } from './time-picker-content';
import { TimePickerContext, type TimePickerContextValue } from './time-picker-context';
import { useTimePickerConfig } from './time-picker-config';
import { TimePickerField } from './time-picker-field';
import { useTimePickerPresence } from './use-time-picker-presence';
import { TimePickerTrigger } from './time-picker-trigger';
import type { TimePickerOpenChangeDetails, TimePickerRenderProps, TimePickerRootProps } from './time-picker.types';

/** The attributes the root owns on top of the field's; a consumer value can never replace them. */
const RESERVED = [...SEGMENTED_FIELD_RESERVED, 'data-state'];

const eventOf = (event: TimePickerEvent): Event | null => ('event' in event ? event.event : null);

/** A fieldset disables the trigger before the picker hears of it, and Firefox and WebKit blur the trigger then. */
const isTriggerLocked = (trigger: HTMLElement | null): boolean => trigger?.matches(':disabled') === true;

/**
 * Computes the props of every part. A hook, so that the compiler lint sees the `send` it receives as a plain
 * argument: the Root keeps the latest state in a ref and `send` reads it only when an event runs.
 */
function useTimePickerParts(state: TimePickerState, send: (event: TimePickerEvent) => void): TimePickerParts {
  return getTimePickerProps(state, send);
}

function TimePickerRootImpl({
  children,
  value,
  defaultValue,
  onValueChange,
  open,
  defaultOpen,
  onOpenChange,
  onOptionSelected,
  min,
  max,
  interval,
  options,
  optionConfig,
  locale,
  hourCycle,
  granularity,
  labels,
  name,
  form,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  disabled,
  readOnly,
  required,
  invalid,
  pending,
  touched,
  dirty,
  submitted,
  hidden,
  onFocus,
  onBlur,
  render,
  ref,
  ...rest
}: TimePickerRootProps): ReactElement {
  const theme = useThemeAttrs(timePickerAnatomy);
  const timeConfig = useTimeFieldConfig({ hourCycle, granularity });
  const config = useTimePickerConfig({ labels, optionConfig });
  const resolvedLocale = useLocale(locale);
  // A server render reads no clock and asks `optionConfig` nothing: it draws no option.
  const onServer = typeof document === 'undefined';
  // The clock, read when the list opens: it gives the day of a time chosen while the value is empty.
  const [today, setToday] = useState(() => (onServer ? new Date(0) : new Date()));
  // A fieldset disables the trigger. The picker hears of it later, and not at all from a shadow root.
  const [refused, setRefused] = useState(false);
  const [highlighted, setHighlighted] = useState<string | undefined>(undefined);
  const [reveal, setReveal] = useState(0);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const [trigger, setTrigger] = useState<HTMLElement | null>(null);
  const partsRef = useRef<TimePickerParts | null>(null);
  const focusOutHeld = useRef(false);

  const handle = useSegmentedField<'option'>({
    componentName: 'TimePicker',
    anatomy: timePickerAnatomy,
    units: getTimeFieldUnits(resolvedLocale, timeConfig.granularity, timeConfig.hourCycle),
    locale: resolvedLocale,
    hourCycle: timeConfig.hourCycle,
    labels: { ...TIME_FIELD_DEFAULT_LABELS, ...timeConfig.labels },
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    name,
    form,
    id,
    ariaLabel,
    ariaLabelledBy,
    ariaDescribedBy,
    disabled,
    readOnly,
    required,
    invalid,
    pending,
    touched,
    dirty,
    submitted,
    hidden,
    onFocus,
    // Focus left the segments and the trigger: an open list closes without a choice.
    onBlur: (event) => {
      if (!focusOutHeld.current) send({ type: 'LIST.DISMISS', reason: 'blur', event: event.nativeEvent });
      onBlur?.(event);
    },
    // Alt+ArrowDown and Escape are the picker's; every other key is the engine's.
    onKeyDown: (event) => partsRef.current?.segmentKeyDown(event.nativeEvent) === true,
  });

  const { rootProps } = handle;
  const interactive = rootProps['data-disabled'] === undefined && rootProps['data-readonly'] === undefined;
  const props: TimePickerProps = {
    ...handle.context,
    segmentLabels: timeConfig.labels,
    granularity: timeConfig.granularity,
    hourCycle: timeConfig.hourCycle,
    labels: config.labels,
    interval,
    fallbackInterval: config.interval,
    options,
    optionConfig: onServer ? undefined : config.optionConfig,
    today,
  };
  // The machine lists the options, because it drops one whose value is no time. A generated list is never empty.
  // `optionConfig` removes no option, so it is not asked.
  const noOption =
    options !== undefined && createTimePickerState({ ...props, optionConfig: undefined }).listItems().length === 0;
  // A list without an option closes like a locked one: nothing is reported, and a bound `open` opens it once it has one.
  const [openModel, setOpenModel, setOpenQuiet] = useLockableOpen<TimePickerOpenChangeDetails>(
    {
      open,
      defaultOpen,
      onOpenChange: onOpenChange
        ? (next, details) => {
            onOpenChange(next, details.reason === 'blur' ? uncancelable(details) : details);
          }
        : undefined,
    },
    { name: 'TimePicker', locked: !interactive || noOption, cancelable: true },
  );
  const isOpen = openModel && !refused;
  const presence = useTimePickerPresence(isOpen);

  const state = createTimePickerState(props, {
    segments: handle.state,
    open: isOpen,
    mounted: presence.mounted,
    highlighted: isOpen ? highlighted : undefined,
  });

  // Read by `send`, which the dismiss layer and the handlers call after the render that made them. `open` is what the
  // machine knows: a second request before the next render (Escape reaches the layer and the key handler) sees it.
  const latest = useRef({ state, handle, trigger, onOptionSelected, open: false });

  /**
   * Opens or closes the list: a change by the user is reported, a close by a lock is not. Returns `false` when
   * `onOpenChange` refused the change.
   */
  const changeOpen = useCallback(
    (
      { open: isNowOpen, reason }: NonNullable<TimePickerTransition['open']>,
      event: Event | null,
      now: Date,
    ): boolean => {
      const current = latest.current;
      latest.current = { ...current, open: isNowOpen };
      if (isTriggerLocked(current.trigger)) {
        // The user did not ask for this close, so it is not reported.
        setRefused(true);
        setOpenQuiet(false);
        return true;
      }
      if (!setOpenModel(isNowOpen, { reason, event })) {
        latest.current = { ...latest.current, open: current.open };
        return false;
      }
      // The new date also causes a render when the parent ignores the request: the model then decides again.
      setToday(now);
      setRefused(false);
      return true;
    },
    [setOpenModel, setOpenQuiet],
  );

  /** The highlight, the scroll to it and the focus that an event asks for. */
  const applyView = useCallback(({ highlight, reveal: isRevealed, focus }: TimePickerTransition): void => {
    if (highlight !== undefined) setHighlighted(highlight ?? undefined);
    if (isRevealed === true) setReveal((tick) => tick + 1);
    if (focus === 'trigger') latest.current.trigger?.focus();
  }, []);

  /** Runs a machine event. Returns `false` only when `onOpenChange` refused the open or the close. */
  const send = useCallback(
    (event: TimePickerEvent): boolean => {
      const current = latest.current;
      const now = new Date();
      const { state: rendered } = current;
      const context = isTriggerLocked(current.trigger) ? { ...rendered.context, disabled: true } : rendered.context;
      const next = transitionTimePicker({ ...rendered, context, open: current.open, today: now }, event);
      if (next === null) return true;
      if (next.value !== undefined) current.handle.setValue(next.value, 'option');
      // A refused change leaves the list, the highlight and the focus as they are; a choice still counts.
      const accepted = next.open === undefined || changeOpen(next.open, eventOf(event), now);
      if (accepted) applyView(next);
      if (next.open === undefined && event.type === 'OPEN.SYNC' && event.open) {
        // Opened from code: the day of the choice is read now, as on an open from the picker.
        setToday(now);
        setRefused(false);
      }
      // A new date, so the author cannot change the value through it.
      if (next.chosen) current.onOptionSelected?.({ value: new Date(next.chosen) });
      return accepted;
    },
    [changeOpen, applyView],
  );
  const holdFocusOut = useCallback((hold: boolean): void => {
    focusOutHeld.current = hold;
  }, []);
  const parts = useTimePickerParts(state, send);
  useIsomorphicLayoutEffect(() => {
    partsRef.current = parts;
  });

  // The open state set from code or kept by the parent: the highlight follows it. The machine is asked after each
  // render while it knows another state, so a list that a fieldset refused opens again.
  useIsomorphicLayoutEffect(() => {
    const known = latest.current.open;
    latest.current = { state, handle, trigger, onOptionSelected, open: openModel };
    if (known !== openModel) send({ type: 'OPEN.SYNC', open: openModel });
  });

  // The highlight follows a value that changes while the list is open: typed, stepped or written from outside.
  const shownTime = handle.state.value?.getTime();
  useIsomorphicLayoutEffect(() => {
    send({ type: 'VALUE.SYNC' });
  }, [shownTime, send]);

  // A picker that becomes read only moves the focus off the trigger it disables.
  const wasInteractive = useRef(interactive);
  useIsomorphicLayoutEffect(() => {
    if (wasInteractive.current === interactive) return;
    wasInteractive.current = interactive;
    if (
      !interactive &&
      trigger !== null &&
      deepActiveElement(trigger.ownerDocument) === trigger &&
      rootProps['data-readonly'] !== undefined
    ) {
      const segment = root?.querySelector<HTMLElement>('[role="spinbutton"]');
      moveFocusInFrame(segment, () => segment?.focus({ focusVisible: true }));
    }
  }, [interactive, trigger, root, rootProps]);

  // The highlighted option scrolls into view at the nearest edge after a key move or an open.
  const { mounted, contentRef } = presence;
  useIsomorphicLayoutEffect(() => {
    if (reveal === 0 || !mounted) return;
    contentRef.current?.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' });
  }, [reveal, mounted, contentRef]);

  const logged = useRef(new Set<string>());
  const { diagnostics } = state;
  useEffect(() => {
    if (!isDevelopment()) return;
    for (const { level, message } of diagnostics) {
      if (logged.current.has(message)) continue;
      logged.current.add(message);
      if (level === 'error') console.error(message);
      else console.warn(message);
    }
  }, [diagnostics]);

  const { attachRoot: attachHandle } = handle;
  const attachRoot = useCallback(
    (node: HTMLElement | null): void => {
      attachHandle(node);
      setRoot(node);
    },
    [attachHandle],
  );
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, attachRoot);

  const context: TimePickerContextValue = {
    handle,
    state,
    parts,
    theme,
    open: isOpen,
    keepMounted: presence.keepMounted,
    root,
    trigger,
    anchor: handle.anchor ?? root,
    contentRef,
    setMounted: presence.setMounted,
    setTrigger,
    send,
    holdFocusOut,
  };
  const rootAttrs = mergeProps(
    {
      ...theme.root,
      ...rootProps,
      'data-state': isOpen ? 'open' : 'closed',
      ref: mergedRef,
      children: (
        <TimePickerContext value={context}>
          {children ?? (
            <>
              <TimePickerField />
              <TimePickerTrigger />
              <TimePickerContent />
            </>
          )}
          {handle.hiddenInput}
        </TimePickerContext>
      ),
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as TimePickerRenderProps;
  return renderContainerRoot<TimePickerRenderProps, undefined>(render, rootAttrs, undefined);
}

/** The {@link TimePickerRoot} component and its `displayName`. */
interface TimePickerRootComponent {
  (props: TimePickerRootProps): ReactElement;
  displayName: string;
}

/**
 * A form control for a time of day: the segments of a Time field, a trigger button and a list of times. The user
 * types the time or picks it from the list. It renders a `<div role="group">` with the field, the trigger and a hidden
 * input for forms.
 *
 * @remarks
 * The list has a time every 30 minutes, or every `interval`, or the `options` you give. The value is a `Date`. It is
 * `null` until a first full time is entered, and again after every segment is cleared; a half-filled picker keeps its
 * last value. Typing or choosing changes only its time and keeps the date; from `null` the date is today. Control it
 * with `value` and `onValueChange`, or set `defaultValue`. The `reason` in the details tells a choice (`'option'`)
 * from typing (`'user'`). `onOptionSelected` tells every choice, also one that keeps the value.
 *
 * The list opens with the trigger, or with Alt+ArrowDown on a segment. DOM focus stays where it is while the list is
 * open, and the highlighted option is named by `aria-activedescendant`. Control it with `open` and `onOpenChange`.
 *
 * With `name`, `FormData` has the time as `HH:mm`, or `HH:mm:ss` with `granularity="second"`, or an empty text. A
 * root without children draws the field, the trigger and the list. The hour cycle, the granularity and the texts of
 * the segments come from the `timeField` config.
 *
 * Inside a `FormField`, the `Label` names the picker and the list lines up with its box. Outside one, give it
 * `aria-label` or `aria-labelledby`.
 *
 * @example
 * <TimePicker.Root aria-label="Start" defaultValue="2026-12-05T14:35" />
 * @example
 * <TimePicker.Root aria-label="Start" interval="15m">
 *   <TimePicker.Field />
 *   <TimePicker.Trigger><TimePicker.TriggerIcon /></TimePicker.Trigger>
 *   <TimePicker.Content />
 * </TimePicker.Root>
 * @cckPart root
 * @param props - The TimePicker.Root props.
 * @returns The rendered picker.
 */
export const TimePickerRoot: TimePickerRootComponent = Object.assign(TimePickerRootImpl, {
  displayName: 'TimePicker.Root',
});
