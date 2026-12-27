'use client';

import {
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent,
  type ReactElement,
  type Ref,
} from 'react';
import {
  getSliderProps,
  isSameSliderValue,
  sliderAnatomy,
  sliderValues,
  transitionSlider,
  type SliderEvent,
  type SliderGesture,
  type SliderProps as MachineProps,
  type SliderThumbIndex,
  type SliderTransition,
} from '@cocokits/machines/slider';
import { toReactProps, useFormParticipation, useLocale, useThemeAttrs } from '@cocokits/react-core';
import { composeEventHandlers } from '../internal/compose-event-handlers';
import { isDevelopment } from '../internal/dev';
import { useFormFieldContext } from '../internal/form-field-context';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useControlHandle } from '../internal/use-control-handle';
import { useControllableState } from '../internal/use-controllable-state';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { heardBlurProps, useFocusedFact } from '../internal/use-focused-fact';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';
import { useMergedRef } from '../internal/use-merged-ref';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useSliderConfig } from './slider-config';
import { SliderContext, type SliderContextValue } from './slider-context';
import type {
  SliderChangeDetails,
  SliderPart,
  SliderRenderProps,
  SliderRootProps,
  SliderState,
  SliderValue,
} from './slider.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** What `dispatch` reads: the latest render, so the handlers created once see current values. */
interface Latest {
  readonly machineState: MachineProps;
  readonly shown: readonly number[];
  readonly setValue: (value: SliderValue, details: SliderChangeDetails) => void;
  readonly onCommit: ((value: SliderValue) => void) | undefined;
  readonly markDirty: () => void;
}

const NAME_FIX =
  'Add an aria-label or aria-labelledby to Slider.Root, a <label for> with text that points at the id of the input, or a Label in a FormField.';

interface WrittenThumbs {
  readonly count?: number;
  readonly ids?: readonly (string | undefined)[];
}

/** The Root renders no handler, so the props it computes need no `send`. */
const ignore = (): void => undefined;

function SliderRootImpl({
  value: valueProp,
  defaultValue,
  onValueChange,
  onValueCommit,
  min,
  max,
  step,
  largeStep,
  minStepsBetweenThumbs,
  orientation = 'horizontal',
  disabled,
  readOnly,
  required,
  invalid,
  pending,
  hidden,
  touched,
  dirty,
  submitted,
  name,
  form,
  id,
  'aria-describedby': ariaDescribedBy,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  format,
  locale: localeProp,
  labels: labelsProp,
  render,
  ref,
  children,
  ...rest
}: SliderRootProps): ReactElement {
  const field = useFormFieldContext();
  const baseId = useId();
  const themeAttrs = useThemeAttrs(sliderAnatomy);
  const { labels } = useSliderConfig({ labels: labelsProp });
  const locale = useLocale(localeProp);
  const rootRef = useRef<HTMLElement | null>(null);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const firstInput = useRef<HTMLInputElement | null>(null);
  const gestureRef = useRef<SliderGesture | null>(null);
  const [gesture, setGesture] = useState<SliderGesture | null>(null);
  const [touchedState, setTouchedState] = useState(false);
  const [dirtyState, setDirtyState] = useState(false);
  // What the Thumbs told the Root: how many they are and the `id` each author wrote.
  const [written, setWritten] = useState<WrittenThumbs>({});
  const thumbs = useRef(new Map<object, readonly [SliderThumbIndex, string | undefined]>());
  // The start value of the uncontrolled state.
  const [startValue] = useState<SliderValue>(() => valueProp ?? defaultValue ?? min ?? 0);
  const [value, setValue] = useControllableState<SliderValue, SliderChangeDetails>({
    value: valueProp,
    defaultValue: startValue,
    onChange: onValueChange,
    name: '<Slider.Root value>',
  });
  const primary = useControlClaim(
    field,
    rootRef,
    'This Slider gets no generated id and no description from the field, and its state does not reach the field.',
  );

  const latest = useRef<Latest | null>(null);
  const participation = useFormParticipation({
    elementRef: firstInput,
    getValue: () => String(latest.current?.shown[0] ?? 0),
    onReset: (event) => {
      setTouchedState(false);
      setDirtyState(false);
      // Nothing changes when the value shown, or the value held (before `min` and `max`), is already that one.
      if ([parts.shown, value].some((current) => isSameSliderValue(current, resetValue))) return;
      setValue(resetValue, { reason: 'form-reset', event });
    },
  });

  const isDisabled = disabled === true || participation.fieldsetDisabled;
  const [focused, setFocused] = useFocusedFact(field, isDisabled, rootRef);

  const machineState: MachineProps = {
    baseId,
    id: id === '' ? undefined : id,
    ariaDescribedBy,
    name,
    value,
    min,
    max,
    step,
    largeStep,
    minStepsBetweenThumbs,
    orientation,
    format,
    locale,
    labels,
    ariaLabel,
    ariaLabelledBy,
    form,
    disabled: isDisabled,
    readOnly,
    required,
    invalid,
    pending,
    touched: touched ?? touchedState,
    dirty: dirty ?? dirtyState,
    submitted: submitted ?? participation.submitted,
    focused,
    hidden,
    thumbs: written.ids?.map((thumbId) => ({ id: thumbId })),
    thumbCount: written.count,
    gesture,
  };
  const fieldArg = field
    ? { ids: primary ? field.ids : undefined, state: field.own, hasLabel: field.hasLabel }
    : undefined;
  const parts = getSliderProps(machineState, ignore, fieldArg);
  // What a form reset restores and reports: the value as the Slider showed it at mount.
  const [resetValue] = useState<SliderValue>(() => parts.shown);
  useControlReport(field, rootRef, primary, parts.control);
  useUnnamedWarning('Slider', firstInput, { fix: NAME_FIX });

  const shown = sliderValues(parts.shown);
  useIsomorphicLayoutEffect(() => {
    latest.current = {
      machineState,
      shown,
      setValue,
      onCommit: onValueCommit,
      markDirty: () => {
        setDirtyState(true);
      },
    };
  });

  // The problems the machine found, once for each text, in development only.
  const logged = useRef(new Set<string>());
  const issueKey = parts.issues.map((issue) => `${issue.level}:${issue.message}`).join('\n');
  useEffect(() => {
    if (!isDevelopment() || issueKey === '') return;
    for (const line of issueKey.split('\n')) {
      if (logged.current.has(line)) continue;
      logged.current.add(line);
      const log = line.startsWith('error:') ? console.error : console.warn;
      log(line.slice(line.indexOf(':') + 1));
    }
  }, [issueKey]);

  const dispatch = useCallback((event: SliderEvent): SliderTransition => {
    const current = latest.current;
    if (current === null) return {};
    const result = transitionSlider({ ...current.machineState, gesture: gestureRef.current }, event);
    if (result.gesture !== undefined) {
      gestureRef.current = result.gesture;
      setGesture(result.gesture);
    }
    if (result.value !== undefined) {
      // A second event before the next render starts from this value.
      latest.current = { ...current, machineState: { ...current.machineState, value: result.value } };
      current.markDirty();
      current.setValue(result.value, { reason: 'user', event: 'event' in event ? event.event : null });
    }
    if (result.commit !== undefined) current.onCommit?.(result.commit);
    if (result.focus !== undefined) inputs.current[result.focus]?.focus({ preventScroll: true });
    if (result.writeBack !== undefined) {
      const input = inputs.current[result.writeBack];
      if (input) input.value = String(current.shown[result.writeBack] ?? 0);
    }
    return result;
  }, []);

  const setInput = useCallback((place: SliderThumbIndex, node: HTMLInputElement | null): void => {
    inputs.current[place] = node;
    if (place === 0) firstInput.current = node;
  }, []);

  const registerThumb = useCallback((index: SliderThumbIndex, thumbId: string | undefined): (() => void) => {
    const token = {};
    const publish = (): void => {
      const entries = [...thumbs.current.values()];
      const idAt = (place: SliderThumbIndex): string | undefined => entries.find(([at]) => at === place)?.[1];
      setWritten({ count: entries.length, ids: [idAt(0), idAt(1)] });
    };
    thumbs.current.set(token, [index, thumbId]);
    publish();
    return () => {
      thumbs.current.delete(token);
      publish();
    };
  }, []);

  const reset = (): void => {
    setTouchedState(false);
    setDirtyState(false);
    participation.clearSubmitted();
  };
  const handleRef = useControlHandle<HTMLElement>({
    focus: (options) => {
      inputs.current[0]?.focus(options);
    },
    reset,
  });
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, rootRef);
  const withHandle = useMergedRef<HTMLElement>(mergedRef, handleRef, undefined);

  const partState: SliderState = {
    orientation,
    disabled: machineState.disabled === true,
    dragging: gesture?.kind === 'pointer',
    value: parts.shown,
  };
  const context: SliderContextValue = {
    state: machineState,
    field: fieldArg,
    dispatch,
    partState,
    gesture: gestureRef,
    setInput,
    registerThumb,
  };

  const ours = {
    ...themeAttrs.root,
    ...toReactProps(parts.root),
    ref: withHandle,
    ...heardBlurProps,
  };
  const props = mergeProps(ours, {
    ...withoutReserved(rest, ['role']),
    onFocus: composeEventHandlers(rest.onFocus, () => {
      setFocused(true);
    }),
    onBlur: composeEventHandlers(rest.onBlur, (event: FocusEvent<HTMLElement>) => {
      if (event.currentTarget.contains(event.relatedTarget)) return;
      setFocused(false);
      setTouchedState(true);
    }),
    children,
  }) as unknown as SliderRenderProps;
  return (
    <SliderContext.Provider value={context}>
      {renderElement<SliderRenderProps, SliderState>(render, 'div', props, partState)}
    </SliderContext.Provider>
  );
}

/**
 * A control that picks a number on a track with one thumb, or a range with two. It renders a `<div>` around the
 * track, the range, the thumbs and the optional value text. Each thumb holds a native `<input type="range">`, so
 * keys, screen readers, touch and forms work as the platform does.
 *
 * The value is a number for one thumb and a pair `[start, end]` for a range. The shape picks the mode, and the
 * thumbs you write must match it. Control it with `value` and `onValueChange`, or set `defaultValue` and let the
 * Slider keep it. A press on the track moves the nearest thumb.
 *
 * Name it. With one thumb, use `aria-label`, `aria-labelledby` or the Label of a `FormField`. A range is a group
 * named the same way. Its thumbs are called "Minimum" and "Maximum" unless you set the `labels`.
 *
 * The root has the state as `data-*` attributes. The `ref` is the root element, with the methods `focus()` and
 * `reset()`.
 *
 * @example
 * <Slider.Root defaultValue={40} aria-label="Volume">
 *   <Slider.Track>
 *     <Slider.Range />
 *     <Slider.Marks>
 *       <Slider.Mark value={0}>0</Slider.Mark>
 *       <Slider.Mark value={100}>100</Slider.Mark>
 *     </Slider.Marks>
 *     <Slider.Thumb />
 *   </Slider.Track>
 *   <Slider.Value />
 * </Slider.Root>
 * @cckPart root
 * @param props - The Root props.
 * @returns The rendered element inside the provider.
 */
export const SliderRoot: SliderPart<SliderRootProps> = Object.assign(SliderRootImpl, {
  displayName: 'Slider.Root',
});
