import { inject, type InjectionKey } from 'vue';
import type { ToggleGroupItem, ToggleGroupToggleFacts } from '@cocokits/machines/toggle-group';

/** What a Toggle tells its ToggleGroup about itself: getters, so a change after mount is seen on the next read. */
export interface ToggleGroupRegistration {
  /** The Toggle's value; `undefined` for a Toggle without one. */
  readonly value: () => string | undefined;
  /** Whether the Toggle is disabled, a disabling fieldset included. */
  readonly disabled: () => boolean;
  /** Whether a disabling fieldset disables the Toggle. */
  readonly fieldsetDisabled: () => boolean;
  /** The native element, `null` before mount. */
  readonly element: () => HTMLElement | null;
}

/** What a ToggleGroup gives its Toggles. */
export interface ToggleGroupContextValue {
  /** The facts the group gives one Toggle; reactive on the group state. */
  readonly facts: (item: ToggleGroupItem) => ToggleGroupToggleFacts;
  /** Registers a Toggle after mount; returns the function that unregisters it. */
  readonly register: (entry: ToggleGroupRegistration) => () => void;
  /** Lists the registered Toggles again: call it after a render that may have moved or changed one. */
  readonly refresh: () => void;
  /** The user pressed the Toggle with this value (`undefined`: a Toggle without a value). */
  readonly press: (value: string | undefined, event: Event) => void;
  /** The owner form was reset; every Toggle reports it, the group acts once per reset. */
  readonly formReset: (event: Event) => void;
}

/** Injection key of the toggle group context. Not exported from any entry point. */
export const TOGGLE_GROUP_KEY: InjectionKey<ToggleGroupContextValue> = Symbol('cck-toggle-group');

/** @returns The context of the nearest ToggleGroup, or `undefined` for a standalone Toggle. */
export function useToggleGroupContext(): ToggleGroupContextValue | undefined {
  return inject(TOGGLE_GROUP_KEY, undefined);
}
