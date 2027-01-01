import { isPlatformBrowser } from '@angular/common';
import {
  Directive,
  PLATFORM_ID,
  TemplateRef,
  ViewContainerRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  untracked,
  type OnDestroy,
} from '@angular/core';
import type { CckDialogAutoFocus, CckDialogRestoreFocus } from '@cocokits/angular/dialog';
import type { CckDialogRef } from '@cocokits/angular/dialog';
import type { MessageDialogField, MessageDialogFieldValue, MessageDialogType } from '@cocokits/machines/message-dialog';
import { CckMessageDialog } from './message-dialog';
import type { MessageDialogMessage } from './message-dialog-types';

/**
 * The shared behavior of the three template dialogs: `open` shows the dialog through `CckMessageDialog`, in the view
 * container of the template, and `closed` carries the answer.
 *
 * @typeParam R - What `closed` carries.
 * @internal
 */
@Directive()
export abstract class CckMessageDialogTemplate<R> implements OnDestroy {
  /**
   * The title; it names the dialog.
   *
   * @cckSemantic message-dialog.title
   */
  readonly title = input.required<string>();
  /**
   * The text of the confirm button. When not set, the `labels.confirm` of the config.
   *
   * @cckSemantic message-dialog.confirmText
   */
  readonly confirmText = input<string>();
  /**
   * The registered name of an icon shown in the header. When not set, there is no icon.
   *
   * @cckSemantic message-dialog.icon
   */
  readonly icon = input<string>();
  /**
   * Whether the header has a close button. When not set, the `closable` of the config.
   *
   * @cckSemantic message-dialog.closable
   */
  readonly closable = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value === undefined ? undefined : booleanAttribute(value)),
  });
  /**
   * Which element gets the focus when the dialog opens. When not set, the least destructive action.
   *
   * @cckSemantic message-dialog.autoFocus
   * @cckParity The Dialog member of the same name.
   */
  readonly autoFocus = input<CckDialogAutoFocus>();
  /**
   * Where the focus goes when the dialog closes. When not set, it goes to the element that had it before the dialog opened.
   *
   * @cckSemantic message-dialog.restoreFocus
   * @cckParity The Dialog member of the same name.
   */
  readonly restoreFocus = input<CckDialogRestoreFocus>();
  /**
   * When the dialog closes because the location changes. When not set, it closes on `'pop-state'`.
   * @cckValue true - The same as `'pop-state'`.
   * @cckValue 'pop-state' - The dialog closes when the user goes back or forward in the history, or the hash changes.
   * @cckValue 'url-change' - The dialog closes on any change of the URL that `Location` reports.
   * @cckValue false - The dialog never closes on navigation.
   * @cckSemantic message-dialog.closeOnNavigation
   * @cckParity The Dialog member of the same name.
   */
  readonly closeOnNavigation = input<boolean | 'pop-state' | 'url-change'>();

  /**
   * Whether the dialog is open. Use `[(open)]` to read and change it.
   * @remarks `openChange` emits `false` when the dialog closes itself, as soon as the close begins. It never emits
   * when the parent changes `open`. When the parent sets it to true during the exit animation, the dialog opens again after it.
   * @cckSemantic message-dialog.open
   * @defaultValue false
   */
  readonly open = model(false);

  /**
   * Emits the answer once after the dialog has closed and the focus is back.
   * @remarks A close without an answer gives `false` for a Confirm, and `undefined` for an Alert and a Prompt. This is
   * a navigation, the parent that sets `open` to false, or the template that leaves the page.
   *
   * For a Select, Autocomplete or radio field of a Prompt, `null` means that the user chose nothing.
   *
   * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
   * `multiple` the text is one item of the list.
   * @example
   * <ng-template cckConfirmDialog title="Delete?" description="Gone." [(open)]="asking" (closed)="onAnswer($event)" />
   * <!-- In the class: onAnswer(confirmed: boolean) { if (confirmed) this.remove(); } -->
   * @cckSemantic message-dialog.closed
   * @cckParity The result of this component.
   */
  readonly closed = output<R>();

  private readonly service = inject(CckMessageDialog);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly content = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private opened: CckDialogRef<unknown, R> | undefined;
  /** The message of the current inputs; the open dialog shows it. */
  private readonly message = computed<MessageDialogMessage>(() => {
    const { description, cancelText } = this.messageOptions();
    return {
      options: {
        title: this.title(),
        ...optional('description', description),
        ...optional('cancelText', cancelText),
        ...optional('confirmText', this.confirmText()),
        ...optional('icon', this.icon()),
        ...optional('closable', this.closable()),
      },
      field: this.fieldOf(),
    };
  });

  constructor() {
    effect(() => {
      const open = this.open();
      untracked(() => {
        if (open) this.show();
        else this.opened?.close();
      });
    });
  }

  /** A dialog that is still in the page closes with its directive. An output is dead after this hook, so it answers now. */
  ngOnDestroy(): void {
    const ref = this.opened;
    if (!ref) return;
    this.opened = undefined;
    ref.close();
    // It replays the answer of a close that had begun.
    ref.beforeClosed().subscribe((result) => {
      this.closed.emit(result as R);
    });
  }

  /** The dialog type. @internal */
  protected abstract readonly type: MessageDialogType;

  /** The message fields the subclass reads from its inputs. @internal */
  protected abstract messageOptions(): {
    readonly description?: string | undefined;
    readonly cancelText?: string | undefined;
  };

  /** The field of a Prompt. @internal */
  protected fieldOf(): MessageDialogField<unknown> | undefined {
    return undefined;
  }

  private show(): void {
    if (this.opened || !this.browser) return;
    const { options, field } = this.message();
    const ref = this.service._open<R>(this.type, {
      options: {
        ...options,
        ...optional('autoFocus', this.autoFocus()),
        ...optional('restoreFocus', this.restoreFocus()),
        ...optional('closeOnNavigation', this.closeOnNavigation()),
        viewContainerRef: this.viewContainerRef,
      },
      field,
      content: this.content,
      live: this.message,
    });
    this.opened = ref;
    ref.beforeClosed().subscribe(() => {
      // The state follows the dialog; the parent's own `false` and a destroyed directive have nothing to change.
      if (this.opened && this.open()) this.open.set(false);
    });
    ref.afterClosed().subscribe((result) => {
      if (!this.opened) return;
      this.opened = undefined;
      this.closed.emit(result as R);
      // The parent opened it again during the exit.
      if (this.open()) this.show();
    });
  }
}

function optional<K extends string, V>(key: K, value: V | undefined): Partial<Record<K, V>> {
  return value === undefined ? {} : ({ [key]: value } as Record<K, V>);
}

/**
 * A dialog with a message and one button, written in a template. It makes no element: write its inputs and outputs
 * on the `ng-template`. The content you write inside it shows in the body, after the description.
 *
 * @example
 * <ng-template cckAlertDialog title="Session expired" description="Sign in again." confirmText="Sign in" [(open)]="expired" />
 * @cckPart alertDialog
 * @cckNoElement
 * @cckSlot default - Your own content, shown in the body after the description. When not set, the body has only the description.
 */
@Directive({ selector: 'ng-template[cckAlertDialog]', exportAs: 'cckAlertDialog' })
export class CckAlertDialog extends CckMessageDialogTemplate<void> {
  /**
   * The message. It describes the dialog.
   *
   * @cckSemantic message-dialog.description
   */
  readonly description = input.required<string>();
  protected readonly type = 'alert';
  protected messageOptions(): { readonly description: string } {
    return { description: this.description() };
  }
}

/**
 * A dialog with a question, a Cancel button and a Confirm button, written in a template. `closed` carries `true` for
 * Confirm and `false` for Cancel, Close, Escape and a close without an answer.
 *
 * @example
 * <ng-template cckConfirmDialog title="Delete project?" description="This cannot be undone." [(open)]="asking" (closed)="onAnswer($event)" />
 * @cckPart confirmDialog
 * @cckNoElement
 * @cckSlot default - Your own content, shown in the body after the description. When not set, the body has only the description.
 */
@Directive({ selector: 'ng-template[cckConfirmDialog]', exportAs: 'cckConfirmDialog' })
export class CckConfirmDialog extends CckMessageDialogTemplate<boolean> {
  /**
   * The question. It describes the dialog.
   *
   * @cckSemantic message-dialog.description
   */
  readonly description = input.required<string>();
  /**
   * The text of the cancel button. When not set, the `labels.cancel` of the config.
   *
   * @cckSemantic message-dialog.cancelText
   */
  readonly cancelText = input<string>();
  protected readonly type = 'confirm';
  protected messageOptions(): { readonly description: string; readonly cancelText: string | undefined } {
    return { description: this.description(), cancelText: this.cancelText() };
  }
}

/**
 * A dialog with one field, a Cancel button and a Confirm button, written in a template. `closed` carries the value of
 * the field, or `undefined` when the dialog was canceled. For a Select, Autocomplete or radio field, `null` means that
 * the user chose nothing.
 *
 * An Autocomplete field also takes a typed text that is no option. The value is then that text, a `string`. With
 * `multiple` the text is one item of the list.
 *
 * @typeParam F - The field; the answer type follows its `type`, `multiple` and `options`.
 * @example
 * <ng-template cckPromptDialog title="Rename" [field]="nameField" [(open)]="renaming" (closed)="onName($event)" />
 * @cckPart promptDialog
 * @cckNoElement
 * @cckSlot default - Your own content, shown in the body after the description. When not set, the body has only the description and the field.
 */
@Directive({ selector: 'ng-template[cckPromptDialog]', exportAs: 'cckPromptDialog' })
export class CckPromptDialog<
  F extends MessageDialogField<unknown> = MessageDialogField<unknown>,
> extends CckMessageDialogTemplate<MessageDialogFieldValue<F> | undefined> {
  /**
   * What the dialog says. When not set, the dialog has no description.
   *
   * @cckSemantic message-dialog.description
   */
  readonly description = input<string>();
  /**
   * The text of the cancel button. When not set, the `labels.cancel` of the config.
   *
   * @cckSemantic message-dialog.cancelText
   */
  readonly cancelText = input<string>();
  /**
   * The one field of the dialog.
   *
   * @cckSemantic message-dialog.field
   */
  readonly field = input.required<F>();
  protected readonly type = 'prompt';
  protected override fieldOf(): MessageDialogField<unknown> {
    return this.field();
  }
  protected messageOptions(): { readonly description: string | undefined; readonly cancelText: string | undefined } {
    return { description: this.description(), cancelText: this.cancelText() };
  }
}
