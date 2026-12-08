import { Directive, Injectable, Injector, inject, input, signal } from '@angular/core';
import { provideInnerThemeOptions } from '@cocokits/angular-core';
import type { CckDialogRef } from '@cocokits/angular/dialog';
import {
  CckMessageDialog,
  type CckAlertDialogOptions,
  type CckConfirmDialogOptions,
  type CckPromptDialogOptions,
  type MessageDialogField,
  type MessageDialogFieldValue,
} from '@cocokits/angular/message-dialog';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

/** The `tone` values of the cocokits theme: the Active Color families. */
export type CckMessageDialogTone = CocokitsThemeConfig['components']['message-dialog']['tone']['values'][number];

/** The cocokits option of one call. */
interface ToneOption {
  /**
   * Color family of the icon and the confirm button of this call; `danger` for an action that cannot be undone. When
   * it is left out the `provideCckTheme` override, then the config default applies; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly tone?: CckMessageDialogTone | null | undefined;
}

/** The options of `CckThemedMessageDialog.alert`: the options of `CckMessageDialog.alert` plus `tone`. */
export type CckThemedAlertDialogOptions = CckAlertDialogOptions & ToneOption;

/** The options of `CckThemedMessageDialog.confirm`: the options of `CckMessageDialog.confirm` plus `tone`. */
export type CckThemedConfirmDialogOptions = CckConfirmDialogOptions & ToneOption;

/**
 * The options of `CckThemedMessageDialog.prompt`: the options of `CckMessageDialog.prompt` plus `tone`.
 *
 * @typeParam F - The field; the answer type follows its `type`, `multiple` and `options`.
 */
export type CckThemedPromptDialogOptions<F extends MessageDialogField<unknown> = MessageDialogField<unknown>> =
  CckPromptDialogOptions<F> & ToneOption;

/**
 * Opens an Alert, a Confirm or a Prompt from code with the cocokits `tone`. Each method is one call of
 * `CckMessageDialog` and returns its `CckDialogRef`. With a `tone` it adds the theme option to that call only, in a
 * child of the call's `injector` (else of its `viewContainerRef`, else of this service); without one it passes the
 * options through, so the `provideCckTheme` override and then the default apply. `null` removes the attribute. The
 * answer, the focus and the config are the ones of `CckMessageDialog`, which keeps working beside it.
 *
 * @example
 * private readonly dialogs = inject(CckThemedMessageDialog);
 *
 * this.dialogs.confirm({ title: 'Delete project?', description: name, confirmText: 'Delete', tone: 'danger' });
 */
@Injectable({ providedIn: 'root' })
export class CckThemedMessageDialog {
  private readonly dialogs = inject(CckMessageDialog);
  private readonly injector = inject(Injector);

  /**
   * Opens a dialog with a message and one button.
   *
   * @param options - The options of `CckMessageDialog.alert` and `tone`.
   * @returns The ref. `afterClosed()` emits `undefined` once the dialog has closed.
   * @example
   * this.dialogs.alert({ title: 'Saved', description: 'Your changes are stored.', icon: 'check', tone: 'success' });
   */
  alert(options: CckThemedAlertDialogOptions): CckDialogRef<unknown, void> {
    return this.dialogs.alert(this.withTone(options));
  }

  /**
   * Opens a dialog with a question, a Cancel button and a Confirm button.
   *
   * @param options - The options of `CckMessageDialog.confirm` and `tone`.
   * @returns The ref. `afterClosed()` emits `true`, `false`, or `undefined` for a close without an answer.
   * @example
   * this.dialogs.confirm({ title: 'Delete project?', description: name, tone: 'danger' }).afterClosed().subscribe(console.log);
   */
  confirm(options: CckThemedConfirmDialogOptions): CckDialogRef<unknown, boolean> {
    return this.dialogs.confirm(this.withTone(options));
  }

  /**
   * Opens a dialog with one field, a Cancel button and a Confirm button.
   *
   * @typeParam F - The field; the type of the answer follows its `type`, `multiple` and `options`.
   * @param options - The options of `CckMessageDialog.prompt` and `tone`.
   * @returns The ref. `afterClosed()` emits the value of the field, or `undefined` when the dialog was cancelled.
   * @example
   * this.dialogs.prompt({ title: 'Rename', field: { type: 'input', label: 'Name' }, tone: 'info' });
   */
  prompt<F extends MessageDialogField<unknown>>(
    options: CckThemedPromptDialogOptions<F>,
  ): CckDialogRef<unknown, MessageDialogFieldValue<F>> {
    return this.dialogs.prompt(this.withTone(options));
  }

  /** The options of the base call: the options without `tone`, with the child injector that holds it. */
  private withTone<O extends ToneOption & Pick<CckAlertDialogOptions, 'injector' | 'viewContainerRef'>>(options: O): O {
    const { tone, ...call } = options;
    if (tone === undefined) return call as unknown as O;
    const parent = call.injector ?? call.viewContainerRef?.injector ?? this.injector;
    const injector = Injector.create({
      providers: [provideInnerThemeOptions(() => ({ 'message-dialog': { tone: signal(tone) } }))],
      parent,
    });
    return { ...call, injector } as unknown as O;
  }
}

/**
 * The cocokits theme option of a message dialog written in a template. It sits on the same `ng-template` as the base
 * `cckAlertDialog`, `cckConfirmDialog` or `cckPromptDialog` and gives `tone` to the dialog with
 * `provideInnerThemeOptions`, so the base view draws `data-cck-color` on the icon and the confirm button. The name
 * carries the `messageDialog` prefix because the element is shared with the base directive.
 *
 * @example
 * <ng-template cckConfirmDialog title="Delete project?" description="This cannot be undone." messageDialogTone="danger" [(open)]="asking" />
 * @cckPart root
 * @cckNoElement
 */
@Directive({
  selector: 'ng-template[cckAlertDialog], ng-template[cckConfirmDialog], ng-template[cckPromptDialog]',
  providers: [
    provideInnerThemeOptions(() => ({ 'message-dialog': { tone: inject(CckMessageDialogTheme).messageDialogTone } })),
  ],
})
export class CckMessageDialogTheme {
  /**
   * Color family of the icon and the confirm button; `danger` for an action that cannot be undone. It resolves in
   * order: this input, then the `provideCckTheme` override, then the config default; `null` removes the attribute.
   *
   * @cckSemantic message-dialog.tone
   */
  readonly messageDialogTone = input<CckMessageDialogTone | null>();
}
