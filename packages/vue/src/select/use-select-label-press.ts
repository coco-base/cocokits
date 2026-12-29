import { watch, type ShallowRef } from 'vue';
import { trackLabelActivation, type LabelActivation } from '@cocokits/cdk/form-control';

/**
 * A click on the label of a field forwards a click to the trigger: it takes the focus and does not open.
 *
 * @internal
 * @param triggerElement - The trigger element.
 * @returns Whether the click that is being handled came from the label. It answers once for each click.
 */
export function useSelectLabelPress(triggerElement: Readonly<ShallowRef<HTMLElement | null>>): () => boolean {
  let labelActivation: LabelActivation | undefined;
  watch(
    triggerElement,
    (element, _previous, onCleanup) => {
      if (!element) return;
      const activation = trackLabelActivation(element);
      labelActivation = activation;
      onCleanup(() => {
        activation.destroy();
        labelActivation = undefined;
      });
    },
    { flush: 'post' },
  );
  return () => labelActivation?.consume() === true;
}
