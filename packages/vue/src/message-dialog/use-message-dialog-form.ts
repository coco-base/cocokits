import { computed, type ComputedRef } from 'vue';
import { omit } from '../internal/record';
import { useDefaultModel } from '../internal/use-default-model';
import type { MessageDialogViewOptions } from './message-dialog-view.types';

/** What the template form of a dialog gives its view. */
export interface MessageDialogForm {
  /** Whether the dialog is open. */
  readonly open: ComputedRef<boolean>;
  /** The options the view reads: the props without the open state. */
  readonly options: ComputedRef<MessageDialogViewOptions>;
  /** The dialog closes itself: turns `open` off and emits `update:open`. */
  readonly close: () => void;
}

/**
 * The open state of a template form (`v-model:open`, or `defaultOpen` for an unbound one) and the options of its view.
 * Call it in `setup` of the component.
 *
 * @internal
 * @param props - The props of the component.
 * @returns The open state, the options and the close function.
 */
export function useMessageDialogForm(props: {
  readonly open?: boolean | undefined;
  readonly defaultOpen?: boolean | undefined;
}): MessageDialogForm {
  const model = useDefaultModel(props, 'open', props.defaultOpen);
  return {
    open: computed(() => model.value === true),
    options: computed(() => omit(props, 'open', 'defaultOpen') as unknown as MessageDialogViewOptions),
    close: () => {
      model.value = false;
    },
  };
}
