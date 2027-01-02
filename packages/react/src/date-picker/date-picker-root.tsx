'use client';

import { isValidElement, useId, useMemo, useRef, useState, type ReactElement, type Ref, type RefObject } from 'react';
import { createFocusVisit } from '@cocokits/cdk/focus';
import {
  createRangeDraft,
  datePickerAnatomy,
  getDatePickerFacts,
  getRootProps,
  getTriggerProps,
  type DatePickerPosition,
} from '@cocokits/machines/date-picker';
import { toReactProps, useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/react-core';
import { useFormFieldContext } from '../internal/form-field-context';
import { FormHiddenInputs } from '../internal/form-hidden-inputs';
import { hasContent } from '../internal/has-content';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { SEGMENTED_FIELD_RESERVED } from '../internal/segmented-field';
import { useControlHandle } from '../internal/use-control-handle';
import { FieldZoneContext, firstSegment, useControlClaim, useControlReport } from '../internal/use-field-control';
import { hasFocusWithin, heardBlurProps } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useLockableOpen } from '../internal/use-lockable-open';
import { useMergedRef } from '../internal/use-merged-ref';
import { useTouchedReset } from '../internal/use-touched-reset';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { PopoverAnchor, PopoverRoot } from '../popover';
import { useDatePickerConfig } from './date-picker-config';
import { DatePickerContext, type DatePickerContextValue } from './date-picker-context';
import {
  DatePickerDefaultLayout,
  focusFieldSegment,
  getCalendarModel,
  ownRest,
  resetFields,
  useDatePickerMachine,
} from './date-picker-helpers';
import type { DatePickerRenderProps } from './date-picker-root.types';
import { factsOf, keyOf, type DatePickerRootInput } from './date-picker-values';
import { useDatePickerFields } from './use-date-picker-fields';
import { useDatePickerEvents, useDatePickerFocused, useDatePickerTrackedFacts } from './use-date-picker-facts';
import { useDatePickerValue } from './use-date-picker-value';

const NAME_FIX =
  'Put the picker in a FormField with a Label, or add an aria-label, or an aria-labelledby that points to an element with text.';

/** Everything a root does behind the form-field claim: the state, the two fields, the popup and the form. */
function DatePickerRootBody({
  range,
  input,
  primary,
  rootRef,
}: {
  readonly range: boolean;
  readonly input: DatePickerRootInput;
  readonly primary: boolean;
  readonly rootRef: RefObject<HTMLElement | null>;
}): ReactElement {
  const { children, render, ref, onFocus, onBlur, onClick, form, ...props } = input;
  const componentName = range ? 'DateRangePicker' : 'DatePicker';
  const field = useFormFieldContext();
  const themeAttrs = useThemeAttrs(datePickerAnatomy);
  const config = useDatePickerConfig({
    ...(props.closeOnSelect === undefined ? {} : { closeOnSelect: props.closeOnSelect }),
    ...(props.labels === undefined ? {} : { labels: props.labels }),
  });
  const locale = useLocale(props.locale);
  const generatedId = useId();
  const firstInput = useRef<HTMLInputElement | null>(null);
  const hiddenText = useRef('');
  const tracked = useDatePickerTrackedFacts();

  const state = useDatePickerValue(range, props, componentName, tracked.markDirty, tracked.unblock);
  const { value, mountValue, draft } = state;
  const participation = useFormParticipation({
    elementRef: firstInput,
    getValue: () => hiddenText.current,
    onReset: (event) => {
      tracked.clear();
      state.syncDraft(mountValue);
      // An equal date in another object is no change.
      if (keyOf(state.live.current.value) !== keyOf(mountValue)) {
        state.commit(mountValue, { reason: 'form-reset', event });
      }
      resetFields(rootRef.current);
    },
  });
  const visit = useRef(createFocusVisit());
  const [focused, setFocused] = useDatePickerFocused(rootRef, {
    visit,
    field,
    selfDisabled: props.disabled === true || participation.fieldsetDisabled,
    layout: `${locale}|${props.minView ?? ''}`,
  });
  const machine = useDatePickerMachine({
    range,
    props,
    locale,
    labels: config.labels,
    generatedId,
    state,
    tracked,
    focused,
    participation,
    field: field ? { ids: primary ? field.ids : undefined, state: field.own, hasLabel: field.hasLabel } : undefined,
  });
  // As the trigger: disabled or read-only, by the picker itself or by its FormField.
  const cannotOpen = getTriggerProps(machine).disabled === true;
  const [open, setOpen] = useLockableOpen(props, { name: componentName, locked: cannotOpen, cancelable: true });
  const openMachine = { ...machine, open };
  const focusSegment = (position: DatePickerPosition, which: 'first' | 'last', options?: FocusOptions): void => {
    focusFieldSegment(rootRef.current, range, position, which, options);
  };
  // The description of the picker reaches each segment: the field's own ids are not given to a field.
  const rootFacts = getRootProps(openMachine, getDatePickerFacts([], null, openMachine));
  const describedBy = rootFacts['aria-describedby'];
  const fields = useDatePickerFields({
    componentName,
    range,
    machine: openMachine,
    describedBy,
    state,
    cannotOpen,
    open,
    setOpen,
    focusSegment,
    setSegmentFocused: setFocused,
  });
  const facts = getDatePickerFacts(
    range ? [factsOf(fields.start.segments), factsOf(fields.end.segments)] : [factsOf(fields.start.segments)],
    range ? draft : null,
    openMachine,
  );
  useIsomorphicLayoutEffect(() => {
    hiddenText.current = facts.formInputs[0]?.values[0] ?? '';
  });
  useControlReport(field, rootRef, primary, facts.control);
  useUnnamedWarning(componentName, rootRef, {
    fix: NAME_FIX,
    key: [props['aria-label'], props['aria-labelledby']].join('|'),
  });

  // The popup lines up with the box of the Form field, else with the root.
  const [rootElement, setRootElement] = useState<HTMLElement | null>(null);
  const anchorElement = field?.inputWrapper ?? rootElement;
  const anchorRef = useMemo(() => ({ current: anchorElement }), [anchorElement]);

  const events = useDatePickerEvents({
    visit,
    range,
    getRoot: () => rootRef.current,
    open,
    value,
    tracked,
    setDraft: state.setDraft,
    onFocus,
    onBlur,
  });

  // The fields show the value again: what the user typed may not be in it.
  const showValue = (): void => {
    state.setDraft(createRangeDraft(state.live.current.value));
    resetFields(rootRef.current);
  };
  // The popup is a part of the picker. In a window without the focus the user is in no field.
  const isVisited = (): boolean => {
    const root = rootRef.current;
    return open || (root !== null && hasFocusWithin(root) && root.ownerDocument.hasFocus());
  };
  useTouchedReset(props.touched, isVisited, showValue);

  const handleRef = useControlHandle<HTMLElement>({
    focus: (options) => {
      focusSegment('start', 'first', options);
    },
    reset: () => {
      tracked.clear();
      participation.clearSubmitted();
      showValue();
    },
  });
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(
    ref,
    elementRef,
    useMergedRef<HTMLElement>(rootRef, handleRef, setRootElement),
  );

  const onInvalid = (): void => {
    tracked.block();
    // The browser focuses the invalid input right after the event, so the first segment takes the focus after it.
    focusSegment('start', 'first');
    setTimeout(() => {
      focusSegment('start', 'first');
    }, 0);
  };
  const closeAfterPick = (event: Event | null): void => {
    if (config.closeOnSelect) setOpen(false, { reason: 'select', event });
  };
  const context: DatePickerContextValue = {
    range,
    fields,
    machine: openMachine,
    facts,
    onClosed: events.onClosed,
    calendar: getCalendarModel({
      props,
      value,
      locale,
      onPick: (next, details) => {
        // The range that is already the value changes no value, so nothing else would fill a cleared field again.
        if (keyOf(next) === keyOf(value)) state.syncDraft(next);
        state.commit(next, { reason: 'user', event: details.event });
        closeAfterPick(details.event);
      },
      onPickedAgain: closeAfterPick,
    }),
  };

  const root = mergeProps(
    {
      ...themeAttrs.root,
      ...toReactProps(getRootProps(openMachine, facts)),
      ...heardBlurProps,
      onFocus: events.onFocus,
      onBlur: events.onBlur,
      ...events.press,
      ref: mergedRef,
      children: (
        <DatePickerContext value={context}>
          <PopoverRoot
            open={open}
            modal
            onOpenChange={(next, details) => {
              if (!setOpen(next, { reason: details.reason, event: details.event })) details.cancel();
            }}
          >
            <PopoverAnchor virtualRef={anchorRef} />
            {hasContent(children) ? children : <DatePickerDefaultLayout range={range} />}
            {facts.formInputs.map((formInput, index) => (
              <FormHiddenInputs
                key={index === 0 ? 'start' : 'end'}
                input={formInput}
                multiple={false}
                form={form}
                always
                inputRef={index === 0 ? firstInput : undefined}
                onInvalid={onInvalid}
              />
            ))}
          </PopoverRoot>
        </DatePickerContext>
      ),
    },
    withoutReserved({ ...ownRest(props), onClick }, SEGMENTED_FIELD_RESERVED),
  );
  return renderContainerRoot<DatePickerRenderProps, undefined>(
    render,
    root as unknown as DatePickerRenderProps,
    undefined,
  );
}

/**
 * The root both components share: it claims the field of a FormField, then renders the body in a zone. */
export function DatePickerRootShell({
  range,
  input,
}: {
  readonly range: boolean;
  readonly input: DatePickerRootInput;
}): ReactElement {
  const field = useFormFieldContext();
  const rootRef = useRef<HTMLElement | null>(null);
  const primary = useControlClaim(
    field,
    rootRef,
    'This picker gets no generated id and no description from the field, and its state does not reach the field.',
    firstSegment,
  );
  // The two fields of the picker are parts of it: they claim nothing and report nothing to the FormField.
  return (
    <FieldZoneContext value>
      <DatePickerRootBody range={range} input={input} primary={primary} rootRef={rootRef} />
    </FieldZoneContext>
  );
}
