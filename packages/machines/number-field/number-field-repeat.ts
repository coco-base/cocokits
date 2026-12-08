/** The pause before a held button starts to repeat, in milliseconds. */
export const STEP_REPEAT_DELAY = 400;

/** The time between two steps of a held button, in milliseconds. */
export const STEP_REPEAT_TICK = 60;

/** The facts of a pointer event `createStepRepeat` reads; a DOM `PointerEvent` fits. */
export interface StepRepeatPointerEvent extends Event {
  /** `'mouse'`, `'pen'` or `'touch'`. */
  readonly pointerType: string;
  /** The button that changed; `0` is the primary button. */
  readonly button: number;
}

/** The button the repeat listens on and where it finds the document and window. A DOM `HTMLElement` fits. */
export interface StepRepeatTarget extends EventTarget {
  /** The document of the button; its `defaultView` is the window. */
  readonly ownerDocument: EventTarget & { readonly defaultView: EventTarget | null };
}

/** What `createStepRepeat` needs from the component. */
export interface StepRepeatOptions {
  /**
   * Commits pending text and steps once. Called for the press, the release of a touch and every repeat.
   *
   * @returns `true` when the value moved; `false` stops a repeat (a limit, a disabled or read-only field).
   */
  readonly step: (event: Event) => boolean;
  /** Moves focus to the input. Called when a mouse or pen press starts, never for touch. */
  readonly focusInput: () => void;
  /** Whether the button cannot step at this moment (its own `disabled`, or the field's). */
  readonly isDisabled: () => boolean;
}

/**
 * Makes a button step once on a press and again while it is held: after 400 ms, every 60 ms. This is the only
 * code of the Number field that uses timers and pointer listeners, and the listeners of a hold exist only while
 * it lasts.
 *
 * - Mouse or pen, primary button down: one step at once; the press does not focus the button, focus goes to the
 *   input; the repeat is armed.
 * - Touch down: no step and no focus move; the repeat is armed. A release before the delay is one step; after it
 *   the steps came while it was held.
 * - Pointer up, `pointercancel`, the pointer leaving the button and a window blur stop the hold. A step that
 *   moves nothing, and a button that becomes disabled, stop it too.
 * - A `click` without a pointer press (`detail` is `0`: assistive technology, `click()`) is one step.
 *
 * @param button - The button to listen on.
 * @param options - The step, the focus move and the disabled check.
 * @returns A function that stops a hold and removes every listener and timer; call it on unmount.
 */
export function createStepRepeat(button: StepRepeatTarget, options: StepRepeatOptions): () => void {
  const doc = button.ownerDocument;
  const view = doc.defaultView;
  let delayTimer: ReturnType<typeof setTimeout> | undefined;
  let tickTimer: ReturnType<typeof setInterval> | undefined;
  let armed = false;
  let delayElapsed = false;
  let touchHold = false;

  function stop(): void {
    clearTimeout(delayTimer);
    clearInterval(tickTimer);
    armed = false;
    doc.removeEventListener('pointerup', onRelease);
    doc.removeEventListener('pointercancel', stop);
    button.removeEventListener('pointerleave', stop);
    view?.removeEventListener('blur', stop);
  }

  function tick(event: Event): void {
    if (options.isDisabled() || !options.step(event)) stop();
  }

  function onRelease(event: Event): void {
    const stepOnRelease = touchHold && !delayElapsed;
    stop();
    if (stepOnRelease && !options.isDisabled()) options.step(event);
  }

  function arm(event: Event, touch: boolean): void {
    armed = true;
    delayElapsed = false;
    touchHold = touch;
    doc.addEventListener('pointerup', onRelease);
    doc.addEventListener('pointercancel', stop);
    button.addEventListener('pointerleave', stop);
    view?.addEventListener('blur', stop);
    delayTimer = setTimeout(() => {
      delayElapsed = true;
      tick(event);
      if (armed)
        tickTimer = setInterval(() => {
          tick(event);
        }, STEP_REPEAT_TICK);
    }, STEP_REPEAT_DELAY);
  }

  function onPointerDown(event: Event): void {
    const pointer = event as StepRepeatPointerEvent;
    if (pointer.button !== 0 || options.isDisabled()) return;
    stop();
    const touch = pointer.pointerType === 'touch';
    if (!touch) {
      event.preventDefault();
      options.focusInput();
      if (!options.step(event)) return;
    }
    arm(event, touch);
  }

  function onClick(event: Event): void {
    if ((event as MouseEvent).detail === 0 && !options.isDisabled()) options.step(event);
  }

  button.addEventListener('pointerdown', onPointerDown);
  button.addEventListener('click', onClick);
  return () => {
    stop();
    button.removeEventListener('pointerdown', onPointerDown);
    button.removeEventListener('click', onClick);
  };
}
