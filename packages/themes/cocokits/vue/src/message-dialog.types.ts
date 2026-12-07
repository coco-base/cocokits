import type {
  AlertDialogEmits as BaseAlertDialogEmits,
  AlertDialogOptions as BaseAlertDialogOptions,
  AlertDialogProps as BaseAlertDialogProps,
  ConfirmDialogEmits as BaseConfirmDialogEmits,
  ConfirmDialogOptions as BaseConfirmDialogOptions,
  ConfirmDialogProps as BaseConfirmDialogProps,
  MessageDialogField,
  MessageDialogFieldValue,
  PromptDialogEmits as BasePromptDialogEmits,
  PromptDialogOptions as BasePromptDialogOptions,
  PromptDialogProps as BasePromptDialogProps,
} from '@cocokits/vue/message-dialog';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

/** The `tone` values of the cocokits theme: the Active Color families. */
export type MessageDialogTone = CocokitsThemeConfig['components']['message-dialog']['tone']['values'][number];

/** The cocokits option of a message dialog written in a template. */
interface ToneProp {
  /**
   * Color family of the icon and the confirm button; `danger` for an action that cannot be undone. It resolves in
   * order: this prop, then the `ThemeProvider` override, then the config default; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly tone?: MessageDialogTone | null | undefined;
}

/**
 * Props of the cocokits AlertDialog: the base props plus `tone`, which draws `data-cck-color` on the icon and the
 * confirm button.
 *
 * @example
 * <AlertDialog v-model:open="open" title="Saved" description="Done." tone="success" icon="check" />
 * @cckPart alertDialog
 */
export interface AlertDialogProps extends BaseAlertDialogProps, ToneProp {}

/**
 * Props of the cocokits ConfirmDialog: the base props plus `tone`, which draws `data-cck-color` on the icon and the
 * confirm button.
 *
 * @example
 * <ConfirmDialog v-model:open="open" title="Delete project?" description="This cannot be undone." tone="danger" />
 * @cckPart confirmDialog
 */
export interface ConfirmDialogProps extends BaseConfirmDialogProps, ToneProp {}

/**
 * Props of the cocokits PromptDialog: the base props plus `tone`, which draws `data-cck-color` on the icon and the
 * confirm button.
 *
 * @example
 * <PromptDialog v-model:open="open" title="Rename" :field="field" tone="info" />
 * @cckPart promptDialog
 */
export interface PromptDialogProps<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends BasePromptDialogProps<F>, ToneProp {}

/** The events of the cocokits AlertDialog. */
export type AlertDialogEmits = BaseAlertDialogEmits;
/** The events of the cocokits ConfirmDialog. */
export type ConfirmDialogEmits = BaseConfirmDialogEmits;
/** The events of the cocokits PromptDialog. */
export type PromptDialogEmits<F extends MessageDialogField<unknown> = MessageDialogField<unknown>> =
  BasePromptDialogEmits<F>;

/** The options of one call of the themed `useMessageDialog()`. */
interface ToneOption {
  /**
   * Color family of the icon and the confirm button of this call; `danger` for an action that cannot be undone. When
   * it is left out the `ThemeProvider` override, then the config default applies; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly tone?: MessageDialogTone | null | undefined;
}

/** The options of `alert`: the base options plus `tone`. */
export interface AlertDialogOptions extends BaseAlertDialogOptions, ToneOption {}

/** The options of `confirm`: the base options plus `tone`. */
export interface ConfirmDialogOptions extends BaseConfirmDialogOptions, ToneOption {}

/** The options of `prompt`: the base options plus `tone`. */
export interface PromptDialogOptions<F extends MessageDialogField<unknown> = MessageDialogField<unknown>>
  extends BasePromptDialogOptions<F>, ToneOption {}

/** The three functions of the themed `useMessageDialog()`. */
export interface MessageDialogApi {
  /** Opens an Alert with the look of `tone`. The Promise resolves when the dialog has closed. */
  alert(options: AlertDialogOptions): Promise<void>;
  /** Opens a Confirm with the look of `tone`. The Promise gives `true` for Confirm and `false` for the rest. */
  confirm(options: ConfirmDialogOptions): Promise<boolean>;
  /** Opens a Prompt with the look of `tone`. The Promise gives the value, or `undefined` when cancelled. */
  prompt<F extends MessageDialogField<unknown>>(
    options: PromptDialogOptions<F>,
  ): Promise<MessageDialogFieldValue<F> | undefined>;
}
