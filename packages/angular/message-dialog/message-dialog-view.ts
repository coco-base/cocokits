import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  ViewEncapsulation,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { CckAttrs, IdGenerator, bindAttrs, injectComponentConfig, themeAttrs } from '@cocokits/angular-core';
import {
  CckDialogBody,
  CckDialogClose,
  CckDialogDescription,
  CckDialogFooter,
  CckDialogHeader,
  CckDialogTitle,
  CCK_DIALOG_DATA,
  CckDialogRef,
} from '@cocokits/angular/dialog';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { getTabbables, moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  getInitialFieldValue,
  getMessageDialogAnswer,
  getMessageDialogProps,
  messageDialogAnatomy,
  messageDialogLabels,
  validateField,
  type MessageDialogLabels,
} from '@cocokits/machines/message-dialog';
import { CCK_MESSAGE_DIALOG_CONFIG, type CckMessageDialogConfig } from './message-dialog-config';
import { CckMessageDialogField } from './message-dialog-field';
import type { MessageDialogMessage, MessageDialogViewData } from './message-dialog-types';

const DEFAULTS: CckMessageDialogConfig & { labels: MessageDialogLabels } = {
  closable: false,
  labels: messageDialogLabels,
};

/**
 * The content of one message dialog that `CckMessageDialog` opens: the icon, title, description, own content, the
 * Prompt's field and the actions, built from the shipped Dialog parts. It is never written in a template.
 *
 * @internal
 */
@Component({
  selector: 'cck-message-dialog',
  imports: [
    NgTemplateOutlet,
    CckAttrs,
    CckSvgIcon,
    CckDialogHeader,
    CckDialogTitle,
    CckDialogClose,
    CckDialogBody,
    CckDialogDescription,
    CckDialogFooter,
    CckMessageDialogField,
  ],
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'parts().root.class',
    '[attr.data-type]': 'parts().root["data-type"]',
  },
  template: `
    <cck-dialog-header>
      @if (message().options.icon; as icon) {
        <span [class]="parts().icon.class" [attr.aria-hidden]="parts().icon['aria-hidden']" [cckAttrs]="theme().icon"
          ><cck-svg-icon [iconName]="icon"
        /></span>
      }
      <h2 cckDialogTitle>{{ message().options.title }}</h2>
      @if (closable()) {
        <button cckDialogClose type="button" [attr.aria-label]="labels().close">
          <cck-svg-icon iconName="close" />
        </button>
      }
    </cck-dialog-header>
    <cck-dialog-body>
      @if (message().options.description; as description) {
        <cck-dialog-description>{{ description }}</cck-dialog-description>
      }
      @if (data.content; as content) {
        <ng-container [ngTemplateOutlet]="content" />
      }
      @if (message().field; as field) {
        <form
          cckMessageDialogField
          [class]="parts().field.class"
          [attr.id]="parts().field.id"
          [attr.novalidate]="parts().field.noValidate ? '' : null"
          [cckAttrs]="theme().field"
          (submit)="submit($event)"
          [field]="field"
          [value]="value()"
          [error]="error()"
          (changed)="change($event)"
        ></form>
      }
    </cck-dialog-body>
    <cck-dialog-footer>
      @if (data.type !== 'alert') {
        <button
          [class]="parts().cancel.class"
          [attr.type]="parts().cancel.type"
          [cckAttrs]="theme().cancel"
          [attr.autofocus]="data.type === 'confirm' ? '' : null"
          (click)="cancel()"
        >
          {{ message().options.cancelText ?? labels().cancel }}
        </button>
      }
      <button
        [class]="parts().confirm.class"
        [attr.type]="parts().confirm.type"
        [attr.form]="parts().confirm.form ?? null"
        [attr.data-pending]="parts().confirm['data-pending'] ?? null"
        [attr.aria-busy]="parts().confirm['aria-busy'] ?? null"
        [attr.aria-disabled]="parts().confirm['aria-disabled'] ?? null"
        [cckAttrs]="theme().confirm"
        [attr.autofocus]="data.type === 'alert' ? '' : null"
        (click)="confirmPress($event)"
      >
        {{ message().options.confirmText ?? labels().confirm }}
      </button>
    </cck-dialog-footer>
  `,
})
export class CckMessageDialogView {
  protected readonly data = inject(CCK_DIALOG_DATA) as MessageDialogViewData;
  private readonly ref = inject(CckDialogRef<unknown, unknown>);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly fieldId = inject(IdGenerator).getId('cck-message-dialog-field');
  /** The message and the field to show: the live ones of a template dialog, else those of the call. */
  protected readonly message = computed<MessageDialogMessage>(() => this.data.live?.() ?? this.data);
  private readonly config = injectComponentConfig('messageDialog', CCK_MESSAGE_DIALOG_CONFIG, DEFAULTS, () => ({
    closable: this.message().options.closable,
  }));
  protected readonly labels = computed(() => ({ ...messageDialogLabels, ...this.config().labels }));
  protected readonly closable = computed(() => this.config().closable === true);
  protected readonly value = signal<unknown>(this.data.field ? getInitialFieldValue(this.data.field) : null);
  protected readonly error = signal<string | null>(null);
  /** The value of the last confirm press. */
  private answer: unknown;
  private readonly control = viewChild(CckMessageDialogField);
  private readonly pending = signal(false);
  protected readonly parts = computed(() =>
    getMessageDialogProps({ type: this.data.type, fieldId: this.fieldId, pending: this.pending() }),
  );
  protected readonly theme = themeAttrs(messageDialogAnatomy);

  constructor() {
    bindAttrs(this.element, () => this.theme().root);
    // The first control of the Prompt starts focused: the shipped first-tabbable rule reads `autofocus`.
    afterRenderEffect(() => {
      if (this.data.type === 'prompt') untracked(() => this.fieldTarget()?.setAttribute('autofocus', ''));
    });
  }

  protected change(value: unknown): void {
    this.value.set(value);
    if (value !== this.answer) this.error.set(null);
  }

  protected cancel(): void {
    this.ref.close(getMessageDialogAnswer(this.data.type, 'cancel'));
  }

  protected confirmPress(event: Event): void {
    if (this.data.type === 'prompt') return; // the submit of the field form decides
    event.preventDefault();
    this.ref.close(getMessageDialogAnswer(this.data.type, 'confirm'));
  }

  protected submit(event: Event): void {
    event.preventDefault();
    const { field } = this.message();
    if (!field || this.pending()) return;
    const answer = this.control()?._complete(this.value()) ?? this.value();
    this.answer = answer;
    const verdict = validateField(field, answer as never, this.labels().required);
    if (verdict instanceof Promise) {
      this.pending.set(true);
      const asked = this.value();
      void verdict.then(
        (text) => {
          this.pending.set(false);
          if (this.ref.getState() !== 'open' || ![asked, answer].includes(this.value())) return;
          this.decide(text ?? null, answer);
        },
        (reason: unknown) => {
          this.pending.set(false);
          throw reason;
        },
      );
    } else {
      this.decide(verdict, answer);
    }
  }

  /** Closes with the answer, or keeps the dialog open and shows why. */
  private decide(text: string | null, answer: unknown): void {
    if (text === null || text === '') {
      this.ref.close(getMessageDialogAnswer(this.data.type, 'confirm', answer));
      return;
    }
    this.error.set(text);
    // The answer of `validate` can come when the user is somewhere else.
    moveFocusInFrame(this.fieldTarget());
    this.control()?._reveal();
  }

  /**
   * The text box of an Autocomplete, which chips can stand before, else the first control the user can reach in the
   * field; for a radio group, the checked radio.
   */
  private fieldTarget(): HTMLElement | undefined {
    const form = this.element.querySelector<HTMLElement>('form');
    if (!form) return undefined;
    return form.querySelector<HTMLElement>('input[role="combobox"]') ?? getTabbables(form)[0];
  }
}
