import { containsDeep } from '@cocokits/utils';
import { focusedElement } from '../deep-active-element';
import { createLiveAnnouncer, type LiveAnnouncer } from '../live-announcer';
import { createDescription, resolveOverlayContainer, type Description, type OverlayContainer } from '../portal';
import { readName } from './read-name';

/** Options of {@link createLoadingAnnouncer}. */
export interface LoadingAnnouncerOptions {
  /**
   * Returns the control that is loading, or `null` while it is not rendered. The description belongs to it, and the
   * loading is announced only while it or an element inside it has the focus.
   */
  readonly getElement: () => Element | null;
  /** The id of the hidden description. Bind it to `aria-describedby` on the control while the description exists. */
  readonly descriptionId: string;
  /** Returns the text of the description, such as "Loading…". */
  readonly getDescription: () => string;
  /**
   * Returns the text to announce, such as "City: loading". `name` is the name of the control, or an empty text when it
   * has none.
   */
  readonly getAnnouncement: (name: string) => string;
  /**
   * Returns the name of the control for the announcement.
   * @defaultValue The name read from the control: `aria-labelledby`, `aria-label`, a table caption or its labels.
   */
  readonly getName?: (() => string) | undefined;
  /**
   * Called when loading starts and ends, and when the answer changes in between. `described` tells whether the
   * description exists. Add the id to `aria-describedby` while it is `true`.
   */
  readonly onDescribedChange: (described: boolean) => void;
  /**
   * How long loading lasts before it is announced, in milliseconds. A shorter loading is not announced.
   * @defaultValue 1000
   */
  readonly delay?: number | undefined;
  /**
   * Runs a callback one animation frame later. Pass your own in a test.
   * @defaultValue `requestAnimationFrame`
   */
  readonly requestFrame?: ((callback: () => void) => void) | undefined;
}

/** Tells a screen reader that one control is loading. */
export interface LoadingAnnouncer {
  /**
   * Says whether the control is loading now. Call it after the control is in the document, and again when the text of
   * the description changes.
   *
   * @remarks
   * A second call with `true` reads the description again, and does not start the delay again. While `getElement`
   * returns `null`, a call with `true` does nothing.
   *
   * @param loading - `true` while the control is loading.
   * @example
   * announcer.update(true);
   */
  update(loading: boolean): void;
  /**
   * Removes the description, stops a pending announcement and releases the live region. It does not call
   * `onDescribedChange`. Calling it again does nothing.
   */
  destroy(): void;
}

/** The announcer that holds the live region, and the control it was made for. */
interface ElementAnnouncer {
  readonly element: Element;
  readonly announcer: LiveAnnouncer;
}

/** The hidden description, with the control and the container it was made for. */
interface PlacedDescription {
  readonly element: Element;
  readonly container: OverlayContainer;
  readonly description: Description;
}

/**
 * Tells a screen reader that a control is loading, in two ways. A hidden description says it when the user reaches the
 * control. An announcement says it once, when the user is already in the control and loading takes long.
 *
 * @remarks
 * The announcement comes when loading has lasted `delay` milliseconds and the focus is in the control. Without the
 * focus it stays silent, also when the focus comes later, because the description covers that. Nothing is said when
 * loading ends.
 *
 * The announcement holds the name of the control, so it is clear when several controls load. The name comes from
 * `getName`, or it is read from the control. `aria-labelledby` comes first, then `aria-label`, then the caption of a
 * table, then the labels.
 *
 * The description and the live region are in the container that `resolveOverlayContainer` of `@cocokits/cdk/portal`
 * returns for the control. They follow it one animation frame after loading starts. So they are inside a dialog that
 * becomes modal right after its content is there.
 *
 * It never writes attributes on the control. You bind `aria-describedby` yourself, and you set `aria-busy="true"` on
 * the control while it is loading.
 *
 * @param options - The control, the texts and the callback.
 * @returns The announcer. Call `destroy()` when the control goes away.
 * @example
 * const input = document.querySelector<HTMLInputElement>('#city')!;
 * const announcer = createLoadingAnnouncer({
 *   getElement: () => input,
 *   descriptionId: 'city-loading',
 *   getDescription: () => 'Loading…',
 *   getAnnouncement: (name) => (name ? `${name}: loading` : 'Loading'),
 *   onDescribedChange: (described) => {
 *     if (described) input.setAttribute('aria-describedby', 'city-loading');
 *     else input.removeAttribute('aria-describedby');
 *   },
 * });
 * input.setAttribute('aria-busy', 'true');
 * announcer.update(true);
 * // When the data is there:
 * input.removeAttribute('aria-busy');
 * announcer.update(false);
 * // Later, when the control goes away:
 * announcer.destroy();
 */
export function createLoadingAnnouncer(options: LoadingAnnouncerOptions): LoadingAnnouncer {
  let loading = false;
  let destroyed = false;
  /** Counts the loading periods: the frame check of an older one does nothing. */
  let period = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let text = '';
  /** The last answer given to `onDescribedChange` in this period. */
  let described: boolean | undefined;
  let placed: PlacedDescription | undefined;
  let live: ElementAnnouncer | undefined;

  const removeDescription = (): void => {
    placed?.description.destroy();
    placed = undefined;
  };

  const describe = (element: Element): void => {
    const container = resolveOverlayContainer(element);
    if (placed?.element !== element || placed.container !== container) {
      removeDescription();
      placed = { element, container, description: createDescription(element, { id: options.descriptionId }) };
    }
    const exists = placed.description.update(text);
    if (exists === described) return;
    described = exists;
    options.onDescribedChange(exists);
  };

  /** Creates or moves the live region, before any text. The new one is there before the old one goes. */
  const placeRegion = (element: Element): ElementAnnouncer => {
    if (live?.element === element) {
      live.announcer.update();
      return live;
    }
    const previous = live;
    live = { element, announcer: createLiveAnnouncer({ element, requestFrame: options.requestFrame }) };
    previous?.announcer.destroy();
    return live;
  };

  const stop = (): void => {
    loading = false;
    period += 1;
    clearTimeout(timer);
    removeDescription();
    described = undefined;
  };

  /**
   * Puts the region and the description where the control is now. It can be in another container than before: a dialog
   * around it became modal, or its view moved.
   */
  const place = (): ElementAnnouncer | undefined => {
    const element = options.getElement();
    if (!element) return undefined;
    const placedRegion = placeRegion(element);
    describe(element);
    return placedRegion;
  };

  const announce = (): void => {
    const region = place();
    if (!region) return;
    const { element, announcer } = region;
    const focused = focusedElement(element.ownerDocument, [element]);
    if (!focused || !containsDeep(element, focused)) return;
    announcer.announce(options.getAnnouncement(options.getName?.() ?? readName(element)));
  };

  const start = (element: Element): void => {
    loading = true;
    period += 1;
    const current = period;
    const requestFrame =
      options.requestFrame ??
      ((callback: () => void) => void element.ownerDocument.defaultView?.requestAnimationFrame(callback));
    requestFrame(() => {
      if (current === period) place();
    });
    timer = setTimeout(announce, options.delay ?? 1000);
  };

  return {
    update(next) {
      if (destroyed) return;
      if (!next) {
        if (!loading) return;
        stop();
        options.onDescribedChange(false);
        return;
      }
      const element = options.getElement();
      if (!element) return;
      text = options.getDescription();
      if (!loading) start(element);
      place();
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      stop();
      live?.announcer.destroy();
      live = undefined;
    },
  };
}
