import {
  computed,
  h,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  useAttrs,
  useSlots,
  useTemplateRef,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import { createStepRepeat, numberFieldAnatomy, type NumberFieldDirection } from '@cocokits/machines/number-field';
import { useThemeAttrs } from '@cocokits/vue-core';
import { partIconNodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useNumberFieldContext } from './number-field.context';

/** The props the two buttons read. */
interface StepperProps {
  readonly disabled?: boolean | undefined;
}

/**
 * The shared body of the two buttons: the machine props, the default icon and the hold-to-repeat. Call it in `setup`
 * of a component with `inheritAttrs: false` and a `root` template ref on its `Primitive`.
 *
 * @internal
 * @param direction - Which button this is.
 * @param partName - The part, for the error message.
 * @param props - The props of the part.
 * @returns What the template binds.
 */
export function useNumberFieldStepper(
  direction: NumberFieldDirection,
  partName: string,
  props: StepperProps,
): {
  readonly bound: () => Record<string, unknown>;
  readonly priorityAttrs: () => string[];
  readonly content: (own: VNode[] | undefined) => VNode[];
  readonly slotContent: () => VNode[];
} {
  const ctx = useNumberFieldContext(partName);
  const themeAttrs = useThemeAttrs(numberFieldAnatomy);
  const attrs = useAttrs();
  const slots = useSlots();
  const root = useTemplateRef<ComponentPublicInstance>('root');
  const iconName = usePartIcon(numberFieldAnatomy.block, direction);
  const machine = computed(() => ctx.parts.value[direction]);
  const blocked = computed(() => props.disabled === true || machine.value.disabled === true);

  let stop: (() => void) | undefined;
  onMounted(() => {
    const element = rootElementOf(root.value);
    if (!element) return;
    stop = createStepRepeat(element, {
      step: (event) => ctx.step(direction, event),
      focusInput: ctx.focusInput,
      isDisabled: () => blocked.value,
    });
  });
  onBeforeUnmount(() => {
    stop?.();
  });

  const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
  return {
    bound: () =>
      mergeProps(
        themeAttrs.value[direction],
        omit(attrs, 'class', 'type', 'tabindex', 'aria-label', 'data-disabled'),
        omit(machine.value, 'class', 'disabled', 'data-disabled'),
        blocked.value ? { disabled: true, 'data-disabled': '' } : {},
        { class: [machine.value.class, attrs.class] },
      ),
    priorityAttrs: () => Object.keys(omit(machine.value, 'class')),
    content,
    slotContent: () => content(slots.default?.()),
  };
}
