import {
  inject,
  isRef,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';
import type { FormFieldControlState } from '@cocokits/machines/form-field';
import { isDevelopment } from '@cocokits/vue-core';
import { FORM_FIELD_KEY, type FormFieldContextValue } from './form-field-context';

/**
 * Marks the content of a zone of a FormField (Leading, Trailing, Prefix, Suffix): a control inside it reads the
 * field's state but does not claim the field, so the Label, the ids and the description stay with the field's own
 * control. Not exported from any entry point.
 */
export const FIELD_ZONE_KEY: InjectionKey<true> = Symbol('cck-field-zone');

/** The first editable segment inside the root, read at the time of use, so it follows segments drawn again. */
export const firstSegment = (root: Element | null): HTMLElement | null =>
  root?.querySelector<HTMLElement>('[data-type][role="spinbutton"]') ?? null;

/**
 * A control's membership in its FormField: after mount it claims the field (the first control to claim is the
 * field's control), reports its state now and whenever it changes, and releases the claim when it unmounts.
 * A control that does not get the claim warns in development. A control in a zone of the field does neither.
 * Call it in `setup`, before the machine call reads the returned flag.
 *
 * @param field - The enclosing field's context, or `undefined` outside a FormField. A ref or a getter follows the
 *   field after mount: the control claims the field it holds, releases the previous one when it changes, and the
 *   zone check applies only while that field is the one around the control's own position in the tree.
 * @param elementRef - The control's native element, set by mount.
 * @param control - The state to report to the field.
 * @param consequence - The end of the warning's second sentence: what the control does not get.
 * @param pressTarget - For a control that fills the box, such as a group of segments: gives the element inside it
 *   that a press on its empty space focuses. It is read on each press.
 * @returns Whether the control is the field's control; `true` until mount, `false` in a zone of a field.
 */
export function useFieldControl(
  field: MaybeRefOrGetter<FormFieldContextValue | undefined>,
  elementRef: Readonly<Ref<HTMLElement | null>>,
  control: () => FormFieldControlState,
  consequence: string,
  pressTarget?: (element: HTMLElement) => HTMLElement | null,
): Ref<boolean> {
  if (typeof field === 'function' || isRef(field))
    return useFollowedFieldControl(field, elementRef, control, consequence, pressTarget);
  if (field && inject(FIELD_ZONE_KEY, false)) return ref(false);
  const primary = ref(true);
  const token = {};
  onMounted(() => {
    const element = elementRef.value;
    if (!field || !element) return;
    primary.value = field.claim(token, element, pressTarget);
    if (primary.value) {
      // The watcher ends with the component.
      watch(
        control,
        (state) => {
          field.report(token, state);
        },
        { immediate: true },
      );
    } else if (isDevelopment()) {
      console.warn(`CocoKits: a FormField holds one control. This control ${consequence}. Use a second FormField.`);
    }
  });
  onBeforeUnmount(() => {
    field?.release(token);
  });
  return primary;
}

/**
 * {@link useFieldControl} for a field that can change after mount: a post-flush watch from mount claims the current
 * field (and its element), reports to it while it holds the claim, and releases it when the field or the element
 * changes and when the control unmounts.
 */
function useFollowedFieldControl(
  field: Exclude<MaybeRefOrGetter<FormFieldContextValue | undefined>, FormFieldContextValue | undefined>,
  elementRef: Readonly<Ref<HTMLElement | null>>,
  control: () => FormFieldControlState,
  consequence: string,
  pressTarget: ((element: HTMLElement) => HTMLElement | null) | undefined,
): Ref<boolean> {
  // The zone check is about the control's own position: it applies to the field around it, not to a reported one.
  const around = inject(FORM_FIELD_KEY, undefined);
  const inZone = inject(FIELD_ZONE_KEY, false);
  const zoned = (current: FormFieldContextValue | undefined): boolean =>
    inZone && current !== undefined && current === around;
  const primary = ref(!zoned(toValue(field)));
  const token = {};
  onMounted(() => {
    // The watcher ends with the component, which runs its cleanup: the claim is released.
    watch(
      [() => toValue(field), elementRef],
      ([current, element], _previous, onCleanup) => {
        primary.value = !zoned(current);
        if (!current || !element || zoned(current)) return;
        primary.value = current.claim(token, element, pressTarget);
        if (!primary.value) {
          if (isDevelopment()) {
            console.warn(
              `CocoKits: a FormField holds one control. This control ${consequence}. Use a second FormField.`,
            );
          }
          return;
        }
        const stop = watch(
          control,
          (state) => {
            current.report(token, state);
          },
          { immediate: true },
        );
        onCleanup(() => {
          stop();
          current.release(token);
        });
      },
      { immediate: true, flush: 'post' },
    );
  });
  return primary;
}
