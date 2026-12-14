import {
  Directive,
  ElementRef,
  Renderer2,
  booleanAttribute,
  inject,
  input,
  signal,
  type Provider,
} from '@angular/core';
import { provideInnerThemeOptions } from '@cocokits/angular-core';
import type { CocokitsThemeConfig } from '@cocokits/theme-cocokits';

type DialogOptions = CocokitsThemeConfig['components']['dialog'];

/** The `size` values of the cocokits theme. */
export type CckDialogSize = DialogOptions['size']['values'][number];

/** The `placement` values of the cocokits theme. */
export type CckDialogPlacement = DialogOptions['placement']['values'][number];

/** A boolean input that keeps `undefined` ("not set") and `null` ("remove the attribute"); a bare attribute is `true`. */
const optionalBoolean = (value: unknown): boolean | null | undefined =>
  value == null ? value : booleanAttribute(value);

/**
 * The cocokits theme options of the Dialog root. It sits on the same element as the base root (the
 * `[cckDialogTriggerFor]` button that applies it, or the `ng-template cckDialog` of a dialog without a trigger). It
 * gives its four options to the parts of the dialog with `provideInnerThemeOptions`, so the base parts bind the
 * attributes in their normal render: `data-size` and `data-placement` on the content, `data-header-divider` on the
 * header and `data-footer-divider` on the footer. It provides nothing else on that element, so it never clashes with
 * another theme directive there. The names carry the `dialog` prefix because the root sits on an element that may
 * have a `size` of its own.
 *
 * @example
 * <button type="button" [cckDialogTriggerFor]="deleteProject" dialogSize="lg" dialogPlacement="end" dialogHeaderDivider>
 *   Open
 * </button>
 * <ng-template #deleteProject>
 *   <dialog cckDialogContent><h2 cckDialogTitle>Delete project</h2></dialog>
 * </ng-template>
 * @cckPart root
 */
@Directive({
  selector: 'button[cckDialogTriggerFor], ng-template[cckDialog]',
  providers: [
    provideInnerThemeOptions(() => {
      const theme = inject(CckDialogTheme);
      return {
        dialog: {
          size: theme.dialogSize,
          placement: theme.dialogPlacement,
          headerDivider: theme.dialogHeaderDivider,
          footerDivider: theme.dialogFooterDivider,
        },
      };
    }),
  ],
})
export class CckDialogTheme {
  /**
   * Width, padding and gap of the window, drawn on the content. It resolves in order: this input, then the
   * `provideCckTheme` override, then the config default; `null` removes the attribute. A dialog opened by the
   * `CckDialog` service takes it from `provideCckDialogThemeOptions` instead.
   *
   * @remarks `full` covers the whole viewport.
   * @cckSemantic dialog.size
   */
  readonly dialogSize = input<CckDialogSize | null>();

  /**
   * Where the window sits: the middle of the viewport, or docked to one edge as a side panel. Drawn on the content.
   *
   * @cckSemantic dialog.placement
   */
  readonly dialogPlacement = input<CckDialogPlacement | null>();

  /**
   * A line below the header. Drawn on the header.
   *
   * @cckSemantic dialog.headerDivider
   */
  readonly dialogHeaderDivider = input<boolean | null | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  });

  /**
   * A line above the footer. Drawn on the footer.
   *
   * @cckSemantic dialog.footerDivider
   */
  readonly dialogFooterDivider = input<boolean | null | undefined, unknown>(undefined, {
    transform: optionalBoolean,
  });

  constructor() {
    // A static option would also stay on the trigger. A root on an `ng-template` has no element and no host
    // binding, so the attributes are removed here and only from an element.
    const host = inject<ElementRef<Node>>(ElementRef).nativeElement;
    if (host.nodeType === ELEMENT_NODE) {
      const renderer = inject(Renderer2);
      for (const name of ['dialogsize', 'dialogplacement', 'dialogheaderdivider', 'dialogfooterdivider']) {
        renderer.removeAttribute(host, name);
      }
    }
  }
}

/** `Node.ELEMENT_NODE`, which the server has no global for. */
const ELEMENT_NODE = 1;

/** The theme options of a Dialog the `CckDialog` service opens. A key that is left out (or `undefined`) is not set; `null` removes the attribute. */
export interface CckDialogThemeOptions {
  readonly size?: CckDialogSize | null;
  readonly placement?: CckDialogPlacement | null;
  readonly headerDivider?: boolean | null;
  readonly footerDivider?: boolean | null;
}

/**
 * Gives theme options to the dialogs the `CckDialog` service opens, which have no root directive. Put it in the
 * `injector` of one `open()` call, or in the `providers` of the component that provides `CckDialog`. For each option
 * the value given here wins, then the `provideCckTheme` override, then the config default; `null` removes the
 * attribute. The nearest provider is the whole level: an option it leaves out never comes from a provider further up.
 * The values do not change after the call. A dialog written in a template takes its options from its own
 * `dialogSize`, `dialogPlacement`, `dialogHeaderDivider` and `dialogFooterDivider` instead.
 *
 * @example
 * providers: [CckDialog, provideCckDialogThemeOptions({ placement: 'end', size: 'sm', headerDivider: true })]
 * @param options - The option values.
 * @returns The provider.
 */
export function provideCckDialogThemeOptions(options: CckDialogThemeOptions): Provider {
  return provideInnerThemeOptions(() => ({
    dialog: Object.fromEntries(Object.entries(options).map(([name, value]) => [name, signal(value)])),
  }));
}
