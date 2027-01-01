import { toRaw, type Ref } from 'vue';

/**
 * Remembers the value of a model now, for a form reset. A model without a value gets `empty` back after a change.
 *
 * @internal
 * @param model - The model of the component, read once in `setup`.
 * @param empty - The value of a component without a value: `null`, or an empty list.
 * @returns The value a reset restores, and `restore`, which writes it. It writes nothing, so it emits nothing, when the
 * model still has that value.
 */
export function useModelRestore<T>(
  model: Ref<T | null | undefined>,
  empty: T,
): { readonly mountValue: T; readonly restore: () => void } {
  const start = model.value ?? null;
  const mountValue = start ?? empty;
  return {
    mountValue,
    restore: () => {
      // A parent that keeps the value in a `ref` gives a list back as another, reactive object.
      const now = toRaw(model.value ?? null);
      if (now !== toRaw(start) && now !== toRaw(mountValue)) model.value = mountValue;
    },
  };
}
