import {
  Component,
  ElementRef,
  ViewEncapsulation,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import {
  CckAttrs,
  IdGenerator,
  checkNameWhenAttached,
  injectComponentConfig,
  injectLocale,
  themeAttrs,
} from '@cocokits/angular-core';
import {
  PROGRESS_NAME_WARNING,
  getProgressProps,
  getProgressValueText,
  progressAnatomy,
  type ProgressValueLabel,
} from '@cocokits/machines/progress';
import { hasAccessibleName } from '@cocokits/utils';
import { CCK_PROGRESS_CONFIG, PROGRESS_DEFAULTS } from './progress-config';

/** A number input: `null` and `undefined` mean "not given", a text is read as a number (a bad text is `NaN`). */
const toValue = (value: unknown): number | null =>
  value === null || value === undefined ? null : numberAttribute(value);

/** A range end: a missing value takes the default. */
const toEnd =
  (fallback: number) =>
  (value: unknown): number =>
    value === null || value === undefined ? fallback : numberAttribute(value);

/**
 * Shows how far a task has come: a known value between `min` and `max`, or no value (indeterminate, "busy"). It draws the track and the indicator itself, then your content: a `cck-progress-label` and a `cck-progress-value`.
 *
 * It has the `progressbar` role and is not focusable. It needs a name: put a `cck-progress-label` inside it, or give `aria-label` or `aria-labelledby`. The component never changes its value. It does not announce that a task is done: the app does that with its own status message.
 *
 * @example
 * <cck-progress [value]="42">
 *   <cck-progress-label>Uploading photos</cck-progress-label>
 *   <cck-progress-value />
 * </cck-progress>
 * @cckPart root
 * @cckPart track
 * @cckPart indicator
 * @cckSlot default - The label and the value. When not set, the progress has only the bar, so name it with `aria-label`.
 */
@Component({
  selector: 'cck-progress',
  exportAs: 'cckProgress',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs],
  host: {
    '[class]': 'parts().root.class',
    '[attr.value]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.format]': 'null',
    '[attr.locale]': 'null',
    '[attr.getValueLabel]': 'null',
    '[attr.id]': 'parts().root.id',
    '[attr.role]': 'parts().root.role',
    '[attr.aria-valuemin]': 'parts().root["aria-valuemin"]',
    '[attr.aria-valuemax]': 'parts().root["aria-valuemax"]',
    '[attr.aria-valuenow]': 'parts().root["aria-valuenow"]',
    '[attr.aria-valuetext]': 'parts().root["aria-valuetext"]',
    '[attr.aria-label]': 'parts().root["aria-label"]',
    '[attr.aria-labelledby]': 'parts().root["aria-labelledby"]',
    '[attr.data-indeterminate]': 'parts().root["data-indeterminate"]',
    '[attr.data-complete]': 'parts().root["data-complete"]',
    '[style.--progress-percent]': 'parts().root.style?.["--progress-percent"]',
  },
  template: `
    <span
      [class]="parts().track.class"
      [attr.data-indeterminate]="parts().track['data-indeterminate']"
      [attr.data-complete]="parts().track['data-complete']"
      [cckAttrs]="theme().track"
    >
      <span
        [class]="parts().indicator.class"
        [attr.data-indeterminate]="parts().indicator['data-indeterminate']"
        [attr.data-complete]="parts().indicator['data-complete']"
        [cckAttrs]="theme().indicator"
      ></span>
    </span>
    <ng-content />
  `,
})
export class CckProgress {
  /**
   * How far the task has come, between `min` and `max`. When not set, or `null`, the progress is indeterminate: there is no `aria-valuenow`.
   * @remarks A number outside the range is cut to it. A number at or above `max` is complete.
   * @defaultValue null
   * @cckSemantic progress.value
   */
  readonly value = input<number | null, unknown>(null, { transform: toValue });

  /**
   * The smallest value.
   * @defaultValue 0
   * @cckSemantic progress.min
   */
  readonly min = input<number, unknown>(0, { transform: toEnd(0) });

  /**
   * The largest value. The progress is complete when the value reaches it.
   * @defaultValue 100
   * @cckSemantic progress.max
   */
  readonly max = input<number, unknown>(100, { transform: toEnd(100) });

  /**
   * How the value text is written, as `Intl.NumberFormat` options. With `style: 'percent'` it formats the fraction (42 of 100 is 0.42); any other style (`unit`, `currency`, `decimal`) formats the value. When not set, the config, else the whole percent such as `42%`.
   * @cckSemantic progress.format
   */
  readonly format = input<Intl.NumberFormatOptions | undefined>(undefined);

  /**
   * The language of the value text, a BCP 47 tag such as `de-DE`. When not set, the `locale` of `provideCckConfig()`, else the `LOCALE_ID` of Angular.
   * @cckSemantic progress.locale
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * Writes the whole value text from the value inside the range and `max`. When not set, `format` or the whole percent writes it.
   * @remarks The text is the text of the value part and `aria-valuetext`. It wins over `format`.
   * @cckSemantic progress.getValueLabel
   */
  readonly getValueLabel = input<ProgressValueLabel | undefined>(undefined);

  /**
   * The `id` of the progress. The label part gets `<id>-label`. When not set, the id is generated.
   * @cckSemantic progress.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The accessible name, as `aria-label`. When not set, the label part or `aria-labelledby` names the progress.
   * @remarks When set, the label part does not name the progress.
   * @cckSemantic progress.ariaLabel
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the progress, as `aria-labelledby`. When not set, the label part names it.
   * @cckSemantic progress.ariaLabelledBy
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  private readonly generatedId = inject(IdGenerator).getId(progressAnatomy.classes.root);
  private readonly appLocale = injectLocale();
  private readonly config = injectComponentConfig('progress', CCK_PROGRESS_CONFIG, PROGRESS_DEFAULTS, () => ({
    format: this.format(),
  }));

  /** The theme attributes of every part; the root's are applied to the host. */
  protected readonly theme = themeAttrs(progressAnatomy);

  private readonly valueText = computed(() =>
    getProgressValueText({
      value: this.value(),
      min: this.min(),
      max: this.max(),
      locale: this.locale() ?? this.appLocale(),
      format: this.config().format,
      getValueLabel: this.getValueLabel(),
    }),
  );

  /**
   * The props of the five parts. The label and the value read it.
   * @internal
   */
  readonly _parts = computed(() =>
    getProgressProps({
      id: this.id() ?? this.generatedId,
      value: this.value(),
      min: this.min(),
      max: this.max(),
      valueText: this.valueText(),
      ariaLabel: this.ariaLabel(),
      ariaLabelledby: this.ariaLabelledBy(),
    }),
  );

  protected readonly parts = this._parts;

  /**
   * The theme records of the parts. The label and the value bind their own.
   * @internal
   */
  readonly _theme = this.theme;

  constructor() {
    if (typeof ngDevMode === 'undefined' || ngDevMode) {
      const logged = new Set<string>();
      effect(() => {
        for (const warning of this._parts().warnings) {
          if (logged.has(warning)) continue;
          logged.add(warning);
          console.warn(warning);
        }
      });
      const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
      checkNameWhenAttached(
        () => host,
        (element) => {
          if (element.getAttribute('aria-hidden') === 'true' || hasAccessibleName(element)) return;
          console.warn(PROGRESS_NAME_WARNING);
        },
      );
    }
  }
}

/**
 * Finds the progress root of a part, or fails with a clear message.
 * @internal
 */
export function injectCckProgress(part: string): CckProgress {
  const root = inject(CckProgress, { optional: true });
  if (!root) throw new Error(`CocoKits: ${part} must be placed inside a <cck-progress>.`);
  return root;
}
