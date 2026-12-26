import {
  Component,
  booleanAttribute,
  ElementRef,
  ViewEncapsulation,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
  type Signal,
} from '@angular/core';
import {
  CckAttrs,
  IdGenerator,
  checkNameWhenAttached,
  injectComponentConfig,
  injectFormParticipation,
  injectLocale,
  themeAttrs,
} from '@cocokits/angular-core';
import { CckFormControlBase } from '@cocokits/angular/form-control';
import type { NumberFormatOptions } from '@cocokits/cdk/i18n';
import {
  DEFAULT_SLIDER_LABELS,
  getSliderMarkIssues,
  getSliderMarkValues,
  getSliderPointer,
  getSliderProps,
  isSameSliderValue,
  resolveSliderScale,
  sliderAnatomy,
  transitionSlider,
  type SliderChangeReason,
  type SliderEvent,
  type SliderLabels,
  type SliderOrientation,
  type SliderParts,
  type SliderProps,
  type SliderThumbAuthor,
  type SliderThumbIndex,
  type SliderValue,
} from '@cocokits/machines/slider';
import type { ChangeDetails, ValueChangeDetails } from '@cocokits/shared';
import { hasAccessibleName } from '@cocokits/utils';
import { CCK_SLIDER_CONFIG } from './slider-config';

/** Keeps `min`, `max` and `largeStep` unset for `null` and `undefined`; a text that is not a number is `NaN`. */
const optionalNumber = (value: unknown): number | undefined => (value == null ? undefined : numberAttribute(value));

/** The value of a Slider: a number for one thumb, or a pair `[start, end]` for a range. */
export type { SliderValue };

/** The options of `format`: the options of `Intl.NumberFormat`. */
export type { NumberFormatOptions };

/** Why the value of a Slider changed. @cckValue 'user' - The user moved a thumb. @cckValue 'form-reset' - The form was reset. */
export type CckSliderChangeReason = SliderChangeReason;

/** The `reason` and the `event` of a change. The `valueChangeDetails` output sends them with the `value`. */
export type CckSliderChangeDetails = ChangeDetails<CckSliderChangeReason>;

/**
 * What the Slider knows about one thumb input, which registers itself.
 * @internal
 */
export interface SliderThumbRegistration {
  /** The native range input. */
  readonly _element: HTMLInputElement;
  /** Whether the author wrote it as the end thumb of a range. */
  readonly _isEnd: boolean;
  /** What the author set on the input. */
  readonly _author: Signal<SliderThumbAuthor>;
}

/**
 * What the Slider knows about one written mark, which registers itself.
 * @internal
 */
export interface SliderMarkRegistration {
  /** The value the mark stands at. */
  readonly value: Signal<number>;
}

/**
 * A slider that picks a number on a track with one thumb, or a range with two thumbs. Each thumb is a native `<input type="range">` that you write inside it, so keys, screen readers, touch and forms work as the platform does. Use `cckSliderThumb` for one thumb, or `cckSliderStartThumb` and `cckSliderEndThumb` for a range.
 *
 * The value is a number for one thumb, or a pair `[start, end]` for a range. The shape of the value must match the thumbs you write; a mismatch logs an error in development.
 *
 * Name one thumb with a label of a form field, `aria-label` or `aria-labelledby` on the input or on the slider. Each thumb of a range has a default name ("Minimum", "Maximum"); name the group with a label, `aria-label` or `aria-labelledby` on the slider.
 *
 * The slider is the form control: Signal Forms works through `[formField]`, and through `ngNoCva` also `formControlName`, `[formControl]` and `ngModel`. The inputs carry `name`, `form`, native reset and a disabled `fieldset`.
 *
 * @example
 * <cck-slider [(value)]="volume" aria-label="Volume"><input cckSliderThumb /></cck-slider>
 * @example
 * <cck-slider [(value)]="price" aria-label="Price">
 *   <input cckSliderStartThumb /><input cckSliderEndThumb />
 *   <cck-slider-mark [value]="0" /><cck-slider-mark [value]="100" />
 *   <output cckSliderValue></output>
 * </cck-slider>
 * @cckPart root
 * @cckPart track
 * @cckPart range
 * @cckPart marks
 * @cckSlot default - Content after the track, such as the value text. When not set, the slider shows only the track.
 */
@Component({
  selector: 'cck-slider',
  exportAs: 'cckSlider',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs],
  host: {
    '[attr.role]': 'parts().root.role ?? null',
    '[attr.aria-label]': 'parts().root["aria-label"] ?? null',
    '[attr.aria-labelledby]': 'parts().root["aria-labelledby"] ?? null',
    '[attr.aria-describedby]': 'parts().root["aria-describedby"] ?? null',
    '[attr.data-orientation]': 'parts().root["data-orientation"]',
    '[attr.data-dragging]': 'parts().root["data-dragging"]',
    '[attr.value]': 'null',
    '[attr.min]': 'null',
    '[attr.max]': 'null',
    '[attr.step]': 'null',
    '[attr.largestep]': 'null',
    '[attr.minstepsbetweenthumbs]': 'null',
    '[attr.orientation]': 'null',
    '[attr.showtickmarks]': 'null',
    '[attr.id]': 'null',
    '[attr.name]': 'null',
    '[attr.form]': 'null',
    '[attr.disabled]': 'null',
    '[attr.readonly]': 'null',
    '[attr.required]': 'null',
    '(focusin)': 'focused.set(true)',
    '(focusout)': 'onFocusOut($event)',
  },
  templateUrl: './slider.html',
})
export class CckSlider extends CckFormControlBase {
  private readonly idGenerator = inject(IdGenerator);
  private readonly generatedId = computed(() => this.idGenerator.getId(sliderAnatomy.classes.root));
  private readonly appLocale = injectLocale();
  private readonly trackRef = viewChild<ElementRef<HTMLElement>>('track');
  private readonly thumbList = signal<readonly SliderThumbRegistration[]>([]);
  private readonly markList = signal<readonly SliderMarkRegistration[]>([]);
  private readonly gesture = signal<SliderProps['gesture']>(null);
  private readonly shownLabels = injectComponentConfig(
    'slider',
    CCK_SLIDER_CONFIG,
    { labels: DEFAULT_SLIDER_LABELS },
    () => {
      const labels = this.labels();
      return labels === undefined ? {} : { labels };
    },
  );
  private mountValue: SliderValue = 0;
  private readonly reported = new Set<string>();

  /**
   * The value: a number for one thumb, or a pair `[start, end]` with `start <= end` for a range. Use `[(value)]` to read and change it. When not set, the slider has one thumb at `min`.
   * @remarks A value from outside is shown snapped to the step grid and clamped to `min` and `max`, and nothing is emitted for it. A pair that is too close is moved apart by `minStepsBetweenThumbs`.
   * @cckSemantic slider.value
   */
  readonly value = model<SliderValue | undefined>(undefined);

  /**
   * Emits after the user changes the value, and after a form reset that changes the value. It sends the new `value`, the `reason` and the `event`.
   * @remarks It never emits when the parent or a forms library changes the value. During a drag it emits at every step.
   * @example
   * <cck-slider (valueChangeDetails)="onChange($event.value, $event.reason)" aria-label="Volume"><input cckSliderThumb /></cck-slider>
   * <!-- In the class: onChange(value: number | readonly [number, number], reason: CckSliderChangeReason) { console.log(value, reason); } -->
   * @cckSemantic *.valueChange
   */
  readonly valueChangeDetails = output<ValueChangeDetails<SliderValue, CckSliderChangeReason>>();

  /**
   * Emits once at the end of a user change, with the whole value. It emits only when the value differs from the one at the start.
   * @remarks It fires after a pointer is released, after a key that changed the value, and after a native `change` event of an input. Use it to save the value, not to follow it while the user drags.
   * @example
   * <cck-slider [(value)]="volume" (valueCommit)="save($event)" aria-label="Volume"><input cckSliderThumb /></cck-slider>
   * <!-- In the class: save(volume: number | readonly [number, number]) { console.log(volume); } -->
   * @cckSemantic slider.valueCommit
   */
  readonly valueCommit = output<SliderValue>();

  /**
   * The lowest value.
   * @defaultValue 0
   */
  readonly min = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * The highest value. The highest value the user can pick is the last step at or below it.
   * @defaultValue 100
   */
  readonly max = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * The distance between two values the user can pick, counted from `min`.
   * @defaultValue 1
   */
  readonly step = input<number, unknown>(1, { transform: numberAttribute });

  /**
   * The step of the Page Up and Page Down keys, and of an arrow key with Shift.
   * @defaultValue 10 times the step
   */
  readonly largeStep = input<number | undefined, unknown>(undefined, { transform: optionalNumber });

  /**
   * How many steps the two thumbs of a range keep between them. With `0`, they may be equal.
   * @defaultValue 0
   */
  readonly minStepsBetweenThumbs = input<number, unknown>(0, { transform: numberAttribute });

  /**
   * Whether the track runs from left to right or from bottom to top.
   * @defaultValue 'horizontal'
   */
  readonly orientation = input<SliderOrientation>('horizontal');

  /**
   * Whether the track shows a mark at every step. A mark under the filled range is marked as in range. To mark chosen values, with or without a label, write a `cck-slider-mark` for each instead.
   * @remarks A `cck-slider-mark` replaces the automatic marks; with both, a warning is logged in development.
   * @cckSemantic none
   * @cckParity The marks are drawn from an input here, not a part.
   * @defaultValue false
   */
  readonly showTickMarks = input(false, { transform: booleanAttribute });

  /**
   * The `Intl.NumberFormat` options for every shown number: the value text and the `aria-valuetext` of the inputs. When not set, the plain number is shown.
   */
  readonly format = input<NumberFormatOptions | undefined>(undefined);

  /**
   * The BCP 47 language tag the numbers are formatted with. When not set, the locale of the app config or `LOCALE_ID` gives it.
   */
  readonly locale = input<string | undefined>(undefined);

  /**
   * The built-in texts: `minimum` and `maximum` name the thumbs of a range, and `range` writes the value text of a range. When not set, the config or the built-in texts are used.
   * @remarks It merges over the config of the Slider one text at a time.
   */
  readonly labels = input<Partial<SliderLabels> | undefined>(undefined);

  /**
   * The `id` of the first input. When not set, it is `<fieldId>-control` inside a form field, or a generated id outside one.
   * @cckSemantic slider.id
   */
  readonly id = input<string | undefined>(undefined);

  /**
   * The `name` that `FormData` sends. A range sends two entries under it, unless a thumb has its own `name`. When not set, the name is the path of the bound forms control, or empty without a forms library.
   * @remarks Signal Forms writes its field name into this input.
   * @cckSemantic slider.name
   * @defaultValue ''
   */
  override readonly name = input('');

  /**
   * The `id` of the form the inputs belong to. Use it when the slider is outside its form. When not set, the form around the slider owns the inputs.
   * @cckSemantic slider.form
   */
  readonly form = input<string | undefined>(undefined);

  /**
   * The accessible name of the slider, as `aria-label`: of the group with two thumbs, of the input with one. When not set, a label of the form field or an `aria-labelledby` names it.
   * @cckSemantic slider.aria-label
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /**
   * The ids of the elements that name the slider, as `aria-labelledby`: the group with two thumbs, the input with one. When not set, a label of the form field or an `aria-label` names it.
   * @cckSemantic slider.aria-labelledby
   */
  readonly ariaLabelledBy = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  protected readonly theme = themeAttrs(sliderAnatomy);

  /** The theme attributes of every part, for the thumb and value directives. @internal */
  readonly _theme = this.theme;

  protected readonly participation = injectFormParticipation({
    element: () => this.thumbs().at(0)?._element,
    getValue: () => String(this._parts().input(0).value),
    onReset: (event) => {
      this.onNativeReset(event);
    },
  });

  private readonly thumbs = computed(() => {
    const list = this.thumbList();
    return [...list.filter((thumb) => !thumb._isEnd), ...list.filter((thumb) => thumb._isEnd)];
  });

  private readonly state = computed<SliderProps>(() => ({
    ...this.facts(),
    baseId: this.generatedId(),
    id: this.id(),
    value: this.value(),
    min: this.min(),
    max: this.max(),
    step: this.step(),
    largeStep: this.largeStep(),
    minStepsBetweenThumbs: this.minStepsBetweenThumbs(),
    orientation: this.orientation(),
    format: this.format(),
    locale: this.locale() ?? this.appLocale(),
    labels: this.shownLabels().labels,
    ariaLabel: this.ariaLabel(),
    ariaLabelledBy: this.ariaLabelledBy(),
    form: this.form(),
    thumbs: this.thumbs().map((thumb) => thumb._author()),
    thumbCount: this.thumbs().length,
    gesture: this.gesture(),
  }));

  private readonly scale = computed(() => resolveSliderScale(this.state()));

  /** The values of the automatic marks: every step with `showTickMarks`, none when a mark is written. */
  protected readonly automaticMarks = computed(() =>
    this.showTickMarks() && this.markList().length === 0 ? getSliderMarkValues(this.scale()) : [],
  );

  protected readonly hasMarks = computed(() => this.showTickMarks() || this.markList().length > 0);

  /** The props of every part, from the machine. @internal */
  readonly _parts: Signal<SliderParts> = computed(() =>
    getSliderProps(
      this.state(),
      (event) => {
        this.send(event);
      },
      this.fieldContext(),
    ),
  );

  protected readonly parts = this._parts;

  constructor() {
    super();
    afterNextRender(() => {
      this.mountValue = this._parts().shown;
    });
    afterRenderEffect(() => {
      for (const issue of this._parts().issues) this.report(issue.level, issue.message);
    });
    afterRenderEffect(() => {
      const written = this.markList();
      const issues =
        written.length > 0
          ? getSliderMarkIssues(
              this.scale(),
              written.map((mark) => mark.value()),
            )
          : this.showTickMarks()
            ? getSliderMarkIssues(this.scale())
            : [];
      for (const issue of issues) this.report(issue.level, issue.message);
      if (written.length > 0 && this.showTickMarks()) {
        this.report(
          'warning',
          'CocoKits: the Slider has `showTickMarks` and a cck-slider-mark; only the written marks are drawn. Remove `showTickMarks`.',
        );
      }
    });
    checkNameWhenAttached(
      () => this.thumbs().at(0)?._element,
      (element) => {
        if (this._parts().count === 1 && !hasAccessibleName(element)) {
          this.report(
            'warning',
            'CocoKits: a Slider has no accessible name. Add a <label cckLabel> with text to the FormField, or an aria-label, a title, an aria-labelledby that points to an element with text.',
          );
        }
      },
    );
  }

  /** Registers a thumb input; the Slider reads the registered thumbs in order. @internal */
  _registerThumb(thumb: SliderThumbRegistration): () => void {
    this.thumbList.update((list) => [...list, thumb]);
    return () => {
      this.thumbList.update((list) => list.filter((candidate) => candidate !== thumb));
    };
  }

  /** Registers a mark element, which the root projects into the marks part. @internal */
  _registerMark(mark: SliderMarkRegistration): () => void {
    this.markList.update((list) => [...list, mark]);
    return () => {
      this.markList.update((list) => list.filter((candidate) => candidate !== mark));
    };
  }

  /** The place of a registered thumb: the start or single thumb is 0, the end thumb is 1. @internal */
  _thumbIndex(thumb: SliderThumbRegistration): SliderThumbIndex {
    return this.thumbs().indexOf(thumb) > 0 ? 1 : 0;
  }

  protected controlElement(): HTMLElement | undefined {
    return this.thumbs().at(0)?._element;
  }

  protected restoreMount(event: Event): void {
    // Nothing changes when the value shown, or the value held (before `min` and `max`), is already the mount value.
    const shown = this._parts().shown;
    if (![shown, this.value() ?? shown].some((current) => isSameSliderValue(current, this.mountValue))) {
      this.value.set(this.mountValue);
      this.valueChangeDetails.emit({ value: this.mountValue, reason: 'form-reset', event });
    }
    this.writeBackAll();
  }

  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && (event.currentTarget as HTMLElement).contains(next)) return;
    this.onBlur();
  }

  protected onPointerDown(event: PointerEvent): void {
    const prevented = this.sendPointer(event, 'TRACK.POINTER_DOWN');
    if (prevented) event.preventDefault();
  }

  protected onPointerMove(event: PointerEvent): void {
    if (this.gesture()?.kind === 'pointer') this.sendPointer(event, 'TRACK.POINTER_MOVE');
  }

  protected onPointerEnd(event: PointerEvent): void {
    if (this.gesture()?.kind === 'pointer') {
      this.send({ type: 'TRACK.POINTER_UP', pointerId: event.pointerId, event });
    }
  }

  /** Measures the track and sends a pointer event; returns whether the press took effect. */
  private sendPointer(event: PointerEvent, type: 'TRACK.POINTER_DOWN' | 'TRACK.POINTER_MOVE'): boolean {
    const track = this.trackRef()?.nativeElement;
    if (!track) return false;
    const { pointer, track: box } = getSliderPointer(this.orientation(), event, track.getBoundingClientRect());
    if (type === 'TRACK.POINTER_MOVE') {
      this.send({ type, pointer, track: box, pointerId: event.pointerId, event });
      return false;
    }
    return this.send({
      type,
      pointer,
      track: box,
      pointerId: event.pointerId,
      button: event.button,
      targetIsInput: event.target instanceof HTMLInputElement,
      event,
    });
  }

  /** Runs the machine for an event and does what it asks. Returns whether it asked for the focus. */
  private send(event: SliderEvent): boolean {
    const result = transitionSlider(this.state(), event);
    const dom = 'event' in event ? event.event : null;
    if (result.gesture !== undefined) this.gesture.set(result.gesture);
    if (result.value !== undefined) {
      this.value.set(result.value);
      this.dirtyState.set(true);
      this.valueChangeDetails.emit({ value: result.value, reason: 'user', event: dom });
    }
    if (result.writeBack !== undefined) this.writeBack(result.writeBack);
    if (result.focus !== undefined) this.thumbs().at(result.focus)?._element.focus({ preventScroll: true });
    if (result.capture && event.type === 'TRACK.POINTER_DOWN') {
      this.trackRef()?.nativeElement.setPointerCapture(event.pointerId);
    }
    if (result.commit !== undefined) this.valueCommit.emit(result.commit);
    return result.focus !== undefined;
  }

  /** Writes the shown number of a thumb back to its native input, which the user moved to a refused number. */
  private writeBack(index: SliderThumbIndex): void {
    const element = this.thumbs().at(index)?._element;
    const shown = String(this._parts().input(index).value);
    if (element && element.value !== shown) element.value = shown;
  }

  private writeBackAll(): void {
    this.writeBack(0);
    if (this._parts().count === 2) this.writeBack(1);
  }

  private report(level: 'warning' | 'error', message: string): void {
    if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
    if (this.reported.has(message)) return;
    this.reported.add(message);
    if (level === 'error') console.error(message);
    else console.warn(message);
  }
}
