import { computed, getCurrentInstance, shallowRef, watch, type Ref } from 'vue';
import { isPropWritten } from '@cocokits/vue-core';

/** Options of {@link useDefaultModel}. */
export interface DefaultModelOptions<V> {
  /**
   * Whether two values of the parent are the same, so that the second one is no write. It is not asked about
   * `undefined`, which is the same only as itself. A model with a date compares the time, because a template often
   * builds a new `Date` on every render.
   *
   * @defaultValue Object.is
   */
  readonly isSameValue?: ((a: Exclude<V, undefined>, b: Exclude<V, undefined>) => boolean) | undefined;
  /**
   * The state of a CocoKits component around this one that keeps the value. The model then keeps no state of its own:
   * it shows this value, and a write only emits. A second state would go wrong when the value changes and changes back
   * before the next render, because the prop stays the same then.
   */
  readonly owner?: Readonly<Ref<V>> | undefined;
  /** Whether a write is not emitted now. An overlay that is locked from the start closes without a report. */
  readonly isSilent?: (() => boolean) | undefined;
}

/** Whether the parent gave a value; `null` is one. */
function isGiven<V>(value: V): value is Exclude<V, undefined> {
  return value !== undefined;
}

/**
 * The state of a model. The ref always holds the shown value: the value of the parent at the start, or `defaultValue`
 * when the parent does not write the prop. A write changes it at once and then emits `update:<name>`; a write of the
 * shown value does nothing. A value of the parent replaces the state only when it changed since the last value the
 * parent passed, and it is never emitted. While the state is the last value of the parent, it takes an equal new one
 * too, so that it never holds an object that the parent replaced.
 *
 * `defaultValue` is read once. A written prop, whatever its value, ignores it. When the parent stops writing the prop,
 * the shown value stays.
 *
 * @internal
 * @param props - The props of the component.
 * @param name - The name of the model prop (`open`, `modelValue`).
 * @param defaultValue - The start value, read now by the caller (`props.defaultOpen`).
 * @param options - How two values of the parent are compared, and who keeps the value.
 * @returns The state, to read and to write.
 */
export function useDefaultModel<T extends object, K extends keyof T & string>(
  props: T,
  name: K,
  defaultValue: T[K],
  options: DefaultModelOptions<T[K]> = {},
): Ref<T[K]> {
  const { isSameValue = Object.is, owner, isSilent } = options;
  const instance = getCurrentInstance();
  if (owner) {
    return computed({
      get: () => owner.value,
      set: (next) => {
        if (!Object.is(next, owner.value)) instance?.emit(`update:${name}`, next);
      },
    });
  }
  const state = shallowRef(isPropWritten(instance, name) ? props[name] : defaultValue) as Ref<T[K]>;

  // The last value of the parent; `props` holds only the newest one.
  let given = props[name];
  watch(
    () => props[name],
    (next) => {
      const last = given;
      given = next;
      // An absent prop is no value of the parent.
      if (!isPropWritten(instance, name)) return;
      const isSame = isGiven(last) && isGiven(next) ? isSameValue(last, next) : last === next;
      if (!isSame || Object.is(state.value, last)) state.value = next;
    },
    // Before the render, and before a handler in the same tick reads the state.
    { flush: 'sync' },
  );

  return computed({
    get: () => state.value,
    set: (next) => {
      if (Object.is(next, state.value)) return;
      // Before the event, so a value that the parent writes in its handler stays.
      state.value = next;
      if (isSilent?.() !== true) instance?.emit(`update:${name}`, next);
    },
  });
}
