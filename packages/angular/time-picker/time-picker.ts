import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  ViewContainerRef,
  ViewEncapsulation,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  forwardRef,
  inject,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
  type TemplateRef,
} from '@angular/core';
import {
  CckAttrs,
  CckDirection,
  CckOverlayLayer,
  CckPortal,
  closeOnLock,
  injectComponentConfig,
  injectPartIconName,
  injectZoneBoundary,
  themeAttrs,
  type LockClose,
} from '@cocokits/angular-core';
import { injectTimeFieldConfig } from '@cocokits/angular/time-field';
import {
  CCK_SEGMENTED_FIELD,
  CckFieldHiddenInput,
  CckFieldSegment,
  CckSegmentedFieldBase,
} from '@cocokits/angular/date-field';
import { CckSvgIcon } from '@cocokits/angular/svg-icon';
import { isFocused, moveFocusInFrame } from '@cocokits/cdk/focus';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import {
  createTimePickerState,
  getTimePickerProps,
  timePickerAnatomy,
  transitionTimePicker,
  type TimePickerEvent,
  type TimePickerInterval,
  type TimePickerLabels,
  type TimePickerOpenReason,
  type TimePickerOption,
  type TimePickerOptionConfig,
  type TimePickerProps,
  type TimePickerTransition,
  type TimePickerValueReason,
} from '@cocokits/machines/time-picker';
import type { TimeFieldProps } from '@cocokits/machines/time-field';
import type { ReasonChangeEvent } from '@cocokits/shared';
import { CCK_TIME_PICKER_CONFIG, type CckTimePickerConfig } from './time-picker-config';
import { createTimePickerOverlay } from './time-picker-overlay';
import { CckTimePickerTriggerIcon } from './time-picker-trigger-icon';

/** The built-in config: the machine owns the defaults of the texts and the interval. */
const DEFAULTS: CckTimePickerConfig = {};

/**
 * Why the value of a Time picker changed.
 * @cckValue 'user' - The user typed or stepped a segment.
 * @cckValue 'option' - The user chose a time from the list.
 * @cckValue 'form-reset' - The form that holds the picker was reset.
 */
export type TimePickerChangeReason = TimePickerValueReason;

/** The `reason` and the `event` of a change. The `valueChangeDetails` output sends them with the `value`. */
export type TimePickerChangeDetails = ReasonChangeEvent<TimePickerChangeReason> & {
  /** The new value: a new Date, or null when every segment was cleared. */
  readonly value: Date | null;
};

/**
 * Why the list of a Time picker opened or closed.
 * @cckValue 'trigger' - The user opened or closed the list with the trigger, or opened it with a key on a segment.
 * @cckValue 'escape' - The user pressed Escape.
 * @cckValue 'outside-press' - The user pressed outside the picker and the list.
 * @cckValue 'select' - The user chose a time.
 * @cckValue 'blur' - The list closed without a choice, as Tab does, or Enter with nothing highlighted.
 * @cckValue 'disabled' - The picker became disabled or read-only, or had no option. This close cannot be refused, so `closePredicate` never gets it.
 */
export type TimePickerOpenChangeReason = TimePickerOpenReason;

/** What `closePredicate` receives: an object with the `reason` why the list is about to close, and the `event` behind it. */
export type TimePickerOpenChangeDetails = ReasonChangeEvent<TimePickerOpenChangeReason>;

/** What the `optionSelected` output sends: the time that the user chose in the list. */
export interface TimePickerOptionSelectedDetails {
  /** The value after the choice: a new `Date`, on the day the value had. */
  readonly value: Date;
}

/**
 * A form control for a time of day: the segments of a Time field, a trigger button and a list of times. The user types the time or picks it from the list. The list has a time every 30 minutes, or every `interval`, or the `options` you give.
 *
 * Name it with the label of a form field, `aria-label` or `aria-labelledby`.
 *
 * The value is a native `Date`. Typing or choosing changes only its time and keeps the date; from `null` the date is today. The list opens with the trigger, or with Alt+ArrowDown on a segment. DOM focus stays where it is while the list is open, and the highlighted option is named by `aria-activedescendant`.
 *
 * The picker works with Signal Forms. Through `ngNoCva` it also works with `formControlName`, `[formControl]` and `ngModel`. With a `name`, it makes one hidden native input that holds the time as `HH:mm` or `HH:mm:ss`.
 *
 * @example
 * <cck-time-picker [(value)]="start" aria-label="Start time" />
 * <!-- In the class: readonly start = a signal that holds a Date or null, start at null. -->
 * @cckPart root
 * @cckPart field
 * @cckPart trigger
 * @cckPart triggerIcon
 * @cckPart content
 * @cckSlot triggerIcon ng-template[cckTimePickerTriggerIcon] - Your own markup for the icon of the trigger. When not set, the part draws the icon of the theme.
 */
@Component({
  selector: 'cck-time-picker',
  exportAs: 'cckTimePicker',
  encapsulation: ViewEncapsulation.None,
  imports: [CckAttrs, CckFieldSegment, CckFieldHiddenInput, CckSvgIcon, NgTemplateOutlet],
  providers: [
    CckPortal,
    CckOverlayLayer,
    { provide: CCK_SEGMENTED_FIELD, useExisting: forwardRef(() => CckTimePicker) },
  ],
  host: {
    '[attr.data-state]': 'parts().root["data-state"]',
    '[attr.labels]': 'null',
    '[attr.granularity]': 'null',
    '[attr.hourcycle]': 'null',
    '[attr.interval]': 'null',
    '[attr.options]': 'null',
    '[attr.optionconfig]': 'null',
    '[attr.side]': 'null',
    '[attr.align]': 'null',
    '[attr.opened]': 'null',
    '[attr.disableclose]': 'null',
    '[attr.closepredicate]': 'null',
  },
  templateUrl: './time-picker.html',
})
export class CckTimePicker extends CckSegmentedFieldBase<'option'> {
  /**
   * Whether the list is open. Use `[(opened)]` to read and change it. Setting it from code moves no focus.
   * @remarks It holds the value you pass, not the current state. `[(opened)]` follows the user and a lock, but not `open()` and `close()`. It is an `input()` with its own output, not a `model()`. A model reports only when its own value changes. After `open()`, `close()` or a time in which the list could not open, it would not report what the user does.
   * @remarks A picker that is disabled or read-only, or that has no option, never shows its list. An open list then closes, `openedChange` emits `false` once, and the list stays closed after that, also when `opened` still says `true`. The user opens it again, or `opened` changes to `false` and then to `true`. With a fixed `true`, the list also stays closed when its options arrive after the first render.
   * @example
   * <cck-time-picker [(opened)]="isOpen" aria-label="Start" />
   * <!-- In the class: readonly isOpen = signal(false); -->
   * @defaultValue false
   * @cckSemantic time-picker.open
   */
  readonly opened = input(false);

  /**
   * Emits `true` or `false` when the user opens or closes the list. It also emits `false` once when the list closes because the picker becomes disabled or read-only, or loses its last option.
   * @remarks It is its own `output()`, not part of a `model()`. A model reports only when its own value changes. After `open()`, `close()` or a time in which the list could not open, it would not report what the user does.
   * @remarks It does not emit for `open()` and `close()`. It is not emitted when you change `opened` yourself, with one exception. When you set `opened` to `true` while the picker is disabled, read-only or without an option, it is answered with one `false`. The answer comes at the latest when that state ends. An `opened` of `true` in the first render of such a picker is not reported.
   * @cckSemantic time-picker.openChange
   * @cckParity Emits a `boolean`; it carries no reason.
   */
  readonly openedChange = output<boolean>();

  /**
   * Whether Escape and a press outside keep the list open. The trigger, a choice, `close()` and a focus leave still close it. When not set, they close the list.
   * @remarks It runs before `closePredicate`. A list that Escape cannot close is harder to leave with the keyboard, so use this input with care.
   * @example
   * <cck-time-picker disableClose aria-label="Start" />
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   * @defaultValue false
   */
  readonly disableClose = input(false, { transform: booleanAttribute });

  /**
   * A function that decides whether a close that the user starts happens. Return `false` to keep the list open. When not set, every close happens.
   * @remarks It runs after `disableClose`, for the trigger, Escape, a press outside and a choice (`'select'`). A refused choice keeps the list open, but its value is written and reported. It does not run for `close()`, for a change of `opened`, or when the picker becomes disabled or read-only. It also does not run for `'blur'`, a close without a choice that the focus or Tab causes.
   * @example
   * <cck-time-picker [closePredicate]="canClose" aria-label="Start" />
   * <!-- In the class: canClose = (details: TimePickerOpenChangeDetails) => details.reason !== 'select'; -->
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  readonly closePredicate = input<((details: TimePickerOpenChangeDetails) => boolean) | undefined>(undefined);

  /**
   * Emits when the user chooses a time in the list with a click, Enter or Space. It also emits when the value already has this time, and when the list stays open. It sends the new `value`, after `valueChange` and `openedChange`.
   * @remarks Typing, a form reset, a write from your code and a close without a choice do not emit it.
   * @example
   * <cck-time-picker aria-label="Start" (optionSelected)="onChosen($event.value)" />
   * <!-- In the class: onChosen(value: Date) { console.log(value); } -->
   * @cckSemantic time-picker.optionSelected
   */
  readonly optionSelected = output<TimePickerOptionSelectedDetails>();

  /**
   * The smallest unit the picker shows. When not set, the Time field config gives it, then `'minute'`.
   * @cckValue hour - The hour is the smallest unit.
   * @cckValue minute - Hour and minute show.
   * @cckValue second - Hour, minute and second show.
   * @defaultValue 'minute'
   * @cckSemantic time-picker.granularity
   */
  readonly granularity = input<'hour' | 'minute' | 'second' | undefined>(undefined);

  /**
   * Whether the hour runs 1 to 12 with an AM or PM segment, or 0 to 23. When not set, the Time field config gives it, then the locale.
   * @cckValue 12 - The hour runs 1 to 12 and an AM or PM segment shows.
   * @cckValue 24 - The hour runs 0 to 23.
   * @cckSemantic time-picker.hourCycle
   */
  readonly hourCycle = input<12 | 24 | undefined>(undefined);

  /**
   * The step of the generated list, as a number of minutes or a text with a unit. When not set, the config gives it, then 30 minutes.
   * @remarks A text is a number with a unit, such as `'15m'`, `'1.5 hours'`, `'90 min'` or `'30s'`; a text without a unit is minutes. So `interval="30"` is 30 minutes, not 30 seconds. It is ignored while `options` is set.
   * @example
   * <cck-time-picker interval="15m" aria-label="Start" />
   * @cckSemantic time-picker.interval
   */
  readonly interval = input<TimePickerInterval | undefined>(undefined);

  /**
   * The times of the list, in the order you give. Each has a `value` (a `Date`, `'HH:mm'` or `'HH:mm:ss'`) and a `label`. When not set, the list is generated from `min`, `max` and `interval`.
   * @cckSemantic time-picker.options
   */
  readonly options = input<readonly TimePickerOption[] | undefined>(undefined);

  /**
   * A function that tells, for each option, whether it is disabled. It gets the time on the day of the value and the label, and returns `{ disabled }`. When not set, the config decides.
   * @cckSemantic time-picker.optionConfig
   */
  readonly optionConfig = input<TimePickerOptionConfig | undefined>(undefined);

  /**
   * The texts of the picker. A text you leave out keeps its default: `trigger` is `'Choose time'`.
   * @defaultValue { trigger: 'Choose time' }
   * @cckSemantic time-picker.labels
   */
  readonly labels = input<Partial<TimePickerLabels> | undefined>(undefined);

  /**
   * The side of the field the list opens on.
   * @defaultValue 'bottom'
   * @cckSemantic time-picker.content.side
   */
  readonly side = input<OverlaySide>('bottom');

  /**
   * How the list lines up with the field along its edge. It moves the popup, not its text.
   * @defaultValue 'start'
   * @cckSemantic time-picker.content.align
   */
  readonly align = input<OverlayAlign>('start');

  protected readonly idPrefix = timePickerAnatomy.classes.root;
  protected readonly theme = themeAttrs(timePickerAnatomy);
  protected readonly triggerIconName = injectPartIconName(timePickerAnatomy.block, 'triggerIcon');
  protected readonly indicatorIconName = injectPartIconName(timePickerAnatomy.block, 'optionIndicator');
  /** The trigger icon the author wrote, when there is one. */
  protected readonly iconSlot = contentChild(CckTimePickerTriggerIcon);

  private readonly rootElement = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly timeConfig = injectTimeFieldConfig(() => ({
    hourCycle: this.hourCycle(),
    granularity: this.granularity(),
  }));
  private readonly config = injectComponentConfig('timePicker', CCK_TIME_PICKER_CONFIG, DEFAULTS, () => ({
    labels: this.labels(),
    optionConfig: this.optionConfig(),
  }));
  private readonly triggerRef = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  private readonly listbox = viewChild<TemplateRef<void>>('listbox');
  private readonly contentRef = viewChild<ElementRef<HTMLElement>>('content');
  private readonly fieldRef = viewChild<ElementRef<HTMLElement>>('field');
  /** The list is open. It follows `opened`, and the picker changes it too. */
  private readonly openState = linkedSignal(() => this.opened());
  private readonly lock: LockClose;
  private readonly mounted = signal(false);
  private readonly highlighted = signal<string | undefined>(undefined);
  private readonly placement = signal<{ side: OverlaySide; align: OverlayAlign } | null>(null);
  private readonly revealTick = signal(0);
  /** The day a choice from an empty value writes. It is read again on each event, so it is right after midnight. */
  private readonly today = signal(new Date(), { equal: (a, b) => a.toDateString() === b.toDateString() });
  private readonly logged = new Set<string>();
  /** The open state as this picker last wrote it: a different value is a change from code. */
  private knownOpen = false;

  /** What the machine reads of the author's inputs, the configs and the facts of the control. */
  private readonly pickerProps = computed<TimePickerProps>(() => ({
    ...(this.contextProps() as Omit<TimeFieldProps, 'granularity' | 'labels'>),
    segmentLabels: this.timeConfig().labels,
    granularity: this.timeConfig().granularity,
    hourCycle: this.timeConfig().hourCycle,
    labels: this.config().labels,
    interval: this.interval(),
    fallbackInterval: this.config().interval,
    options: this.options(),
    optionConfig: this.config().optionConfig,
    today: this.today(),
    side: this.placement()?.side ?? this.side(),
    align: this.placement()?.align ?? this.align(),
  }));

  protected readonly context = computed(() => createTimePickerState(this.pickerProps()).context);

  private readonly state = computed(() =>
    createTimePickerState(this.pickerProps(), {
      segments: this.shownState(),
      open: this.openState(),
      mounted: this.mounted(),
      highlighted: this.highlighted(),
    }),
  );

  protected readonly items = computed(() => this.state().items);
  protected readonly parts = computed(() => getTimePickerProps(this.state(), this.send));
  private readonly cannotOpen = computed(() => this.parts().trigger.disabled === true);
  /** The machine lists the `options`, also of a closed list, because it drops one whose value is no time. */
  private readonly hasNoOption = computed(
    () =>
      this.options() !== undefined &&
      createTimePickerState({ ...this.pickerProps(), optionConfig: undefined }).listItems().length === 0,
  );

  private readonly overlay = createTimePickerOverlay({
    isOpen: this.openState,
    mounted: this.mounted,
    setMounted: (mounted) => {
      this.mounted.set(mounted);
    },
    trigger: this.triggerRef,
    root: this.rootElement,
    fieldAnchor: this.fieldAnchor,
    listbox: this.listbox,
    content: computed(() => this.contentRef()?.nativeElement ?? null),
    side: this.side,
    align: this.align,
    setPlacement: (placement) => {
      this.placement.set(placement);
    },
    send: (event) => this.send(event),
    portal: inject(CckPortal),
    zone: injectZoneBoundary(),
    direction: inject(CckDirection),
    layer: inject(CckOverlayLayer),
    parentLayer: inject(CckOverlayLayer, { optional: true, skipSelf: true }),
  });

  constructor() {
    super();
    inject(CckPortal).useContainer(inject(ViewContainerRef));
    this.lock = closeOnLock({
      open: this.openState,
      givenOpen: this.opened,
      locked: computed(() => this.cannotOpen() || this.hasNoOption()),
      trigger: () => this.triggerRef()?.nativeElement,
      fieldsetDisabled: this.participation.fieldsetDisabled,
      close: (isReported) => {
        this.openState.set(false);
        if (isReported) this.openedChange.emit(false);
      },
    });
    // The open state set from code: the highlight follows it. An opening waits until the picker has heard that its
    // `fieldset` is enabled again.
    effect(() => {
      const open = this.openState();
      const isWaiting = open && this.cannotOpen();
      untracked(() => {
        if (isWaiting || open === this.knownOpen) return;
        this.knownOpen = open;
        this.send({ type: 'OPEN.SYNC', open });
      });
    });
    // Read only moves focus off the trigger it disables.
    afterRenderEffect(() => {
      if (!this.cannotOpen()) return;
      untracked(() => {
        const trigger = this.triggerRef()?.nativeElement;
        if (!trigger || !isFocused(trigger)) return;
        if (this.parts().root['data-readonly'] === undefined) return;
        const segment = this.controlElement();
        moveFocusInFrame(segment, () => segment?.focus({ focusVisible: true }));
      });
    });
    // The highlight follows a value that changes while the list is open: typed, stepped or written from outside.
    const shownTime = computed(() => this.segmentState().value?.getTime());
    effect(() => {
      shownTime();
      untracked(() => this.send({ type: 'VALUE.SYNC' }));
    });
    // The highlighted option scrolls into view at the nearest edge after an open or a key move. An open waits
    // until the list is rendered and placed: before that it has no scroll box to move.
    let revealed = 0;
    afterRenderEffect(() => {
      const tick = this.revealTick();
      const content = this.contentRef()?.nativeElement;
      if (tick === revealed || !content || this.placement() === null) return;
      revealed = tick;
      content.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' });
    });
    effect(() => {
      if (typeof ngDevMode !== 'undefined' && !ngDevMode) return;
      for (const { level, message } of this.state().diagnostics) {
        if (this.logged.has(message)) continue;
        this.logged.add(message);
        if (level === 'error') console.error(message);
        else console.warn(message);
      }
    });
  }

  /**
   * Opens the list. It does nothing while the picker is disabled or read only, or has no option. It does not emit `openedChange`.
   * @example
   * // picker = viewChild.required(CckTimePicker)
   * this.picker().open();
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  open(): void {
    if (!this.lock.refusesOpen() && this.state().listItems().length > 0) this.openState.set(true);
  }

  /**
   * Closes the list. The value stays. It does not emit `openedChange`.
   * @example
   * // picker = viewChild.required(CckTimePicker)
   * this.picker().close();
   * @cckParity Only this framework has this member.
   * @cckSemantic none
   */
  close(): void {
    this.openState.set(false);
  }

  /** Focus left the segments and the trigger: an open list closes without a choice. */
  protected override onBlur(): void {
    super.onBlur();
    // A press outside is being decided: the focus move it causes must not close the list on its own.
    if (!this.overlay.focusOutHeld()) this.send({ type: 'LIST.DISMISS', reason: 'blur', event: null });
  }

  protected override handleKey(event: KeyboardEvent): boolean {
    return this.parts().segmentKeyDown(event);
  }

  protected override segmentHost(): HTMLElement {
    return this.fieldRef()?.nativeElement ?? this.rootElement;
  }

  /** Applies an event; `false` when it has no effect or when its close is refused. */
  private readonly send = (event: TimePickerEvent): boolean => {
    this.today.set(new Date());
    const next = transitionTimePicker(this.state(), event);
    if (next === null) return false;
    const refused = this.isRefused(next, event);
    if (!refused && next.highlight !== undefined) this.highlighted.set(next.highlight ?? undefined);
    // A choice counts also when its close is refused.
    if (next.value !== undefined) this.setValue(next.value, 'option');
    if (!refused && next.open) this.applyOpen(next.open.open, event);
    if (next.reveal) this.revealTick.update((tick) => tick + 1);
    if (next.chosen !== undefined) this.optionSelected.emit({ value: new Date(next.chosen) });
    if (next.focus === 'trigger') this.triggerRef()?.nativeElement.focus();
    return !refused;
  };

  /** Whether `disableClose` or `closePredicate` refuses the close. A `blur` and a lock are never refused. */
  private isRefused({ open }: TimePickerTransition, event: TimePickerEvent): boolean {
    if (!open || open.open || open.reason === 'blur' || event.type === 'OPEN.SYNC' || this.cannotOpen()) return false;
    const { reason } = open;
    if (this.disableClose() && (reason === 'escape' || reason === 'outside-press')) return true;
    return this.closePredicate()?.({ reason, event: 'event' in event ? event.event : null }) === false;
  }

  private applyOpen(open: boolean, event: TimePickerEvent): void {
    // The answer to a write from code is not reported.
    const isReported = event.type !== 'OPEN.SYNC';
    if (isReported && !open) this.lock.beforeClose();
    this.setOpen(open);
    if (isReported) this.openedChange.emit(open);
  }

  private setOpen(open: boolean): void {
    this.knownOpen = open;
    this.openState.set(open);
    if (open) this.overlay.startDismissLayer();
    else this.overlay.stopDismissLayer();
  }
}
