import {
  DestroyRef,
  Directive,
  ElementRef,
  InjectionToken,
  inject,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { bindAttrs } from '@cocokits/angular-core';
import { focusOnPress } from '@cocokits/cdk/focus';
import { selectAnatomy, type SelectContentProps } from '@cocokits/machines/select';
import type { ThemeAttrs } from '@cocokits/shared';

/** What hears the focus events of the list. The list is portaled, so the Select does not hear them. @internal */
export interface SelectContentFocus {
  readonly focusIn: () => void;
  readonly focusOut: (event: FocusEvent) => void;
}

/**
 * What the content part needs from the Select. A token, not the `CckSelect` class: the Select imports this
 * file for its template, so importing the class here would be a cycle.
 *
 * @internal
 */
export interface SelectContentHost {
  /** The props of the content part. */
  readonly _contentProps: Signal<SelectContentProps>;
  /** The theme attributes of the content part. */
  readonly _contentTheme: Signal<ThemeAttrs>;
  /** The element of the content while it is rendered. */
  readonly _contentElement: WritableSignal<HTMLElement | null>;
  /** Hears the focus events of the content. */
  readonly _contentFocus: SelectContentFocus;
}

/** Provided by `CckSelect` for the content in its portal template. @internal */
export const CCK_SELECT_CONTENT_HOST = new InjectionToken<SelectContentHost>('CCK_SELECT_CONTENT_HOST');

/**
 * The listbox of the Select, inside the portal template of `CckSelect`. It renders the content props and
 * registers its element with the Select. Internal.
 *
 * @internal
 */
@Directive({
  selector: '[cckSelectContent]',
  host: {
    '[class]': 'props().class',
    '[id]': 'props().id',
    '[attr.role]': 'props().role',
    '[attr.aria-multiselectable]': 'props()["aria-multiselectable"]',
    '[attr.aria-labelledby]': 'props()["aria-labelledby"]',
    '[attr.aria-label]': 'props()["aria-label"]',
    '[attr.data-state]': 'props()["data-state"]',
    '[attr.data-multiple]': 'props()["data-multiple"]',
    '[attr.data-empty]': 'props()["data-empty"] ?? null',
    '[attr.data-side]': 'props()["data-side"]',
    '[attr.data-align]': 'props()["data-align"]',
    '(mousedown)': 'onMouseDown($event)',
    '(focusin)': 'focus.focusIn()',
    '(focusout)': 'focus.focusOut($event)',
  },
})
export class CckSelectContent {
  private readonly host = inject(CCK_SELECT_CONTENT_HOST);
  protected readonly props = this.host._contentProps;
  protected readonly focus = this.host._contentFocus;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const { element } = this;
    this.host._contentElement.set(element);
    inject(DestroyRef).onDestroy(() => {
      this.host._contentElement.update((current) => (current === element ? null : current));
    });
    bindAttrs(element, this.host._contentTheme);
  }

  /**
   * A press on the options keeps the focus where it is. The header and the footer hold controls of their own, which take
   * the focus in every browser. A press beside them keeps it.
   */
  protected onMouseDown(event: MouseEvent): void {
    const { header, footer } = selectAnatomy.classes;
    if (event.target instanceof Element && event.target.closest(`.${header}, .${footer}`)) {
      focusOnPress(event, this.element);
    } else this.props().onMouseDown(event);
  }
}
