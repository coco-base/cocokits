'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import {
  createFormParticipation,
  type FormParticipation,
  type FormParticipationBaseOptions,
  type FormParticipationOptions,
} from '@cocokits/cdk/form-control';

/** Options all modes of {@link useFormParticipation} share. */
interface UseFormParticipationBaseOptions {
  /** Called after an uncanceled reset of the owner form, once the browser has reset the element. */
  readonly onReset?: ((event: Event) => void) | undefined;
}

/** Text mode: the sync writes the value of the text control. */
export interface UseFormParticipationTextOptions extends UseFormParticipationBaseOptions {
  /**
   * Ref of the native text control. A `button`, the trigger of a custom control such as the Select, takes part
   * for the reset, the submit attempt and the disabling fieldset; give `getValue` the button's own value.
   */
  readonly elementRef: RefObject<HTMLInputElement | HTMLTextAreaElement | HTMLButtonElement | null>;
  /** The model value as the DOM should show it; read on every sync. */
  readonly getValue: () => string;
  readonly getChecked?: undefined;
  readonly onUncheckedByGroup?: undefined;
}

/** Checked mode: the sync writes `checked` of a native checkbox or radio. */
export interface UseFormParticipationCheckedOptions extends UseFormParticipationBaseOptions {
  /** Ref of the native checkbox or radio. */
  readonly elementRef: RefObject<HTMLInputElement | null>;
  /** The model's checked state as the DOM should show it; read on every sync. */
  readonly getChecked: () => boolean;
  readonly getValue?: undefined;
  /**
   * Radio: called with the `change` event when the user checked another radio of the same group and this
   * element is unchecked. Whether it is given is read when the element mounts.
   */
  readonly onUncheckedByGroup?: ((event: Event) => void) | undefined;
}

/** Container mode: the element holds a control that can come and go. The sync does nothing. */
export interface UseFormParticipationContainerOptions extends UseFormParticipationBaseOptions {
  /** Ref of the element around the control. */
  readonly elementRef: RefObject<HTMLElement | null>;
  /** The form the control belongs to; read when a form resets or submits. */
  readonly getForm: () => HTMLFormElement | null;
  readonly getValue?: undefined;
  readonly getChecked?: undefined;
}

/** Options of {@link useFormParticipation}. */
export type UseFormParticipationOptions =
  UseFormParticipationTextOptions | UseFormParticipationCheckedOptions | UseFormParticipationContainerOptions;

/** What {@link useFormParticipation} returns. */
export interface FormParticipationBinding {
  /** Whether an ancestor fieldset disables the element; `false` until mount. */
  readonly fieldsetDisabled: boolean;
  /** Whether the owner form was submitted since the last reset; `false` until then. */
  readonly submitted: boolean;
  /** Clears `submitted`, as a form reset does; the next submit of the owner form sets it again. */
  readonly clearSubmitted: () => void;
  /** Writes the model value to the element when the two differ; does nothing before mount and after unmount. */
  readonly syncValue: () => void;
}

/** The options of the cdk instance: the mode is read once, the functions follow the latest render. */
function toCdkOptions(
  latest: RefObject<UseFormParticipationOptions>,
  element: HTMLElement,
  callbacks: FormParticipationBaseOptions,
): FormParticipationOptions {
  const { current } = latest;
  if ('getForm' in current) {
    const getForm = (): HTMLFormElement | null => ('getForm' in latest.current ? latest.current.getForm() : null);
    return { ...callbacks, element, getForm };
  }
  if (current.getChecked === undefined) {
    const control = element as HTMLInputElement;
    return { ...callbacks, element: control, getValue: () => latest.current.getValue?.() ?? '' };
  }
  const onUncheckedByGroup = (event: Event): void => {
    if (latest.current.getChecked !== undefined) latest.current.onUncheckedByGroup?.(event);
  };
  return {
    ...callbacks,
    element: element as HTMLInputElement,
    getChecked: () => latest.current.getChecked?.() ?? false,
    onUncheckedByGroup: current.onUncheckedByGroup === undefined ? undefined : onUncheckedByGroup,
  };
}

/**
 * Binds a native text, checkbox or radio control to its owner form with the cdk form-control module. The cdk instance
 * is created in an effect after mount and destroyed on unmount. StrictMode's second effect run gets a fresh one.
 *
 * The element is read after every render of the component. When the ref holds another element, the hook follows that one.
 *
 * `getValue`, `getChecked`, `onReset` and `onUncheckedByGroup` are read through a ref that a layout effect assigns. So
 * the functions of the latest committed render run. React 19.0 is supported, and it has no `useEffectEvent`.
 *
 * @param options - The element ref, the value or checked state to show and the callbacks.
 * @returns The fieldset and submit facts, and the sync action.
 */
export function useFormParticipation(options: UseFormParticipationOptions): FormParticipationBinding {
  const [fieldsetDisabled, setFieldsetDisabled] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const instance = useRef<FormParticipation | null>(null);
  const bound = useRef<HTMLElement | null>(null);
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  /** Follows the element in place of the last one; `null` only leaves the last one. */
  const bind = useCallback((element: HTMLElement | null): void => {
    instance.current?.destroy();
    bound.current = element;
    const callbacks = {
      onReset: (event: Event) => latest.current.onReset?.(event),
      onFieldsetDisabledChange: setFieldsetDisabled,
      onSubmittedChange: setSubmitted,
    };
    instance.current = element && createFormParticipation(toCdkOptions(latest, element, callbacks));
  }, []);
  // Runs after every commit: React can replace the element while the component stays.
  useEffect(() => {
    if (options.elementRef.current !== bound.current) bind(options.elementRef.current);
  });
  useEffect(
    () => () => {
      bind(null);
    },
    [bind],
  );

  const syncValue = useCallback(() => instance.current?.syncValue(), []);
  const clearSubmitted = useCallback(() => {
    setSubmitted(false);
  }, []);
  return { fieldsetDisabled, submitted, clearSubmitted, syncValue };
}
