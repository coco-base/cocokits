import { defineComponent, h, renderSlot, useAttrs, type Component, type PropType } from 'vue';
import { useLocale, useThemeAttrs, Primitive, type AsTag } from '@cocokits/vue-core';
import type { Anatomy, AnatomyPart } from '@cocokits/shared';
import { isSameDateInput } from './is-same-date-input';
import { Nodes } from './own-content';
import { provideSegmentedField, useSegmentedField } from './segmented-field';
import type { SegmentedFieldBase, SegmentedFieldBaseProps, SegmentedFieldHandle } from './segmented-field.types';
import { useDefaultModel } from './use-default-model';

/** The root props of a block that the shared setup reads. */
export type SegmentedFieldRootProps = SegmentedFieldBaseProps & {
  readonly min?: Date | string | undefined;
  readonly max?: Date | string | undefined;
};

/** What differs between the blocks: the name, the anatomy, the units, the texts and the hour cycle. */
export interface SegmentedFieldRootSpec {
  /** The name of the block, for development messages, such as `DateField`. */
  readonly componentName: string;
  /** The anatomy of the block: a root and a segment. */
  readonly anatomy: Anatomy<string, { readonly root: AnatomyPart; readonly segment: AnatomyPart }>;
  /** The units of the block for the resolved locale. */
  readonly units: (locale: string) => SegmentedFieldBase['units'];
  /** The texts of the block: the defaults under the config. */
  readonly labels: () => SegmentedFieldBase['labels'];
  /** The hour cycle of the block, when it has one. */
  readonly hourCycle?: (() => SegmentedFieldBase['hourCycle']) | undefined;
}

/**
 * The setup that the root of every segmented block shares: the model, the field engine, the focus events and the
 * handle for the parts below. Internal: a block root calls it after it resolves what is its own.
 *
 * @internal
 * @param props - The props of the root.
 * @param emit - The `focus` and `blur` events of the root.
 * @param spec - What differs between the blocks.
 * @returns The handle of the field and `bound`, which gives the attributes of the root element.
 */
export function useSegmentedFieldRoot(
  props: SegmentedFieldRootProps,
  emit: ((event: 'focus', payload: FocusEvent) => void) & ((event: 'blur', payload: FocusEvent) => void),
  spec: SegmentedFieldRootSpec,
): { readonly handle: SegmentedFieldHandle; readonly bound: () => Record<string, unknown> } {
  const attrs = useAttrs();
  const themeAttrs = useThemeAttrs(spec.anatomy);
  const locale = useLocale(() => props.locale);
  const model = useDefaultModel(props, 'modelValue', props.defaultValue, { isSameValue: isSameDateInput });
  const handle = useSegmentedField({
    componentName: spec.componentName,
    model,
    form: () => props.form,
    context: () => ({
      anatomy: spec.anatomy,
      units: spec.units(locale.value),
      locale: locale.value,
      labels: spec.labels(),
      hourCycle: spec.hourCycle?.(),
      min: props.min,
      max: props.max,
      name: props.name,
      id: props.id,
      ariaLabel: props.ariaLabel,
      ariaLabelledBy: props.ariaLabelledby,
      ariaDescribedBy: props.ariaDescribedby,
      disabled: props.disabled,
      readOnly: props.readonly,
      required: props.required,
      invalid: props.invalid,
      pending: props.pending,
      touched: props.touched,
      dirty: props.dirty,
      submitted: props.submitted,
      hidden: props.hidden,
    }),
    onFocus: (event) => {
      emit('focus', event);
    },
    onBlur: (event) => {
      emit('blur', event);
    },
  });
  provideSegmentedField(handle);
  return { handle, bound: () => handle.rootBound(attrs, themeAttrs.value.root) };
}

/**
 * The element and the children that the root of every segmented block shares: the root element, the segments
 * (the default slot, or one `input` for each segment) and the hidden input. Internal.
 *
 * @internal
 */
export const SegmentedFieldRootView: Component = defineComponent({
  name: 'CckSegmentedFieldRootView',
  inheritAttrs: false,
  props: {
    handle: { type: Object as PropType<SegmentedFieldHandle>, required: true },
    bound: { type: Object as PropType<Record<string, unknown>>, required: true },
    as: { type: [String, Object, Function] as PropType<AsTag | Component>, required: true },
    input: { type: [Object, Function] as PropType<Component>, required: true },
  },
  setup(props, { slots }) {
    return () =>
      h(Primitive, { ref: props.handle.setRoot, ...props.bound, as: props.as }, () => [
        // `renderSlot` shows the fallback when the slot gives nothing, as when a wrapper forwards an empty one.
        renderSlot(slots, 'default', { segments: props.handle.segments.value }, () =>
          props.handle.segments.value.map((segment) => h(props.input, { key: segment.id, segment })),
        ),
        h(Nodes, { nodes: props.handle.hiddenInputs() }),
      ]);
  },
});
