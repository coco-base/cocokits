import { afterRenderEffect, DestroyRef, inject, signal, untracked, type Signal } from '@angular/core';
import { createLoadingAnnouncer, type LoadingAnnouncer } from '@cocokits/cdk/async-data';

/** Options of {@link injectLoadingAnnouncer}. */
export interface InjectLoadingAnnouncerOptions {
  /**
   * Returns the control that is loading, or `null` while it is not rendered. Read a view query here when the control is
   * in the template, so the description comes when the control does.
   */
  readonly getElement: () => Element | null;
  /** Returns whether the control is loading. */
  readonly getLoading: () => boolean;
  /** The id of the hidden description. Bind it to `aria-describedby` on the control while the returned signal is `true`. */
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
   * How long loading lasts before it is announced, in milliseconds. A shorter loading is not announced.
   * @defaultValue 1000
   */
  readonly delay?: number | undefined;
}

/**
 * Tells a screen reader that a control is loading, with the loading announcer of the cdk async-data module: a hidden
 * description, and one announcement when loading lasts while the focus is in the control. Call it in an injection
 * context. Nothing runs on the server.
 *
 * @remarks
 * It writes no attribute. Bind `aria-busy` to the loading state, and `aria-describedby` to the id while the returned
 * signal is `true`.
 *
 * @param options - How to read the control, the loading state and the texts.
 * @returns Whether the description exists.
 */
export function injectLoadingAnnouncer(options: InjectLoadingAnnouncerOptions): Signal<boolean> {
  const described = signal(false);
  let announcer: LoadingAnnouncer | undefined;

  // Angular runs this outside its zone, so the timers that the announcer starts cause no change detection.
  afterRenderEffect({
    write: () => {
      const loading = options.getLoading();
      if (loading) {
        // The announcer reads both itself. They are read here to run again when the control appears or the text changes.
        options.getElement();
        options.getDescription();
      }
      untracked(() => {
        announcer ??= createLoadingAnnouncer({
          getElement: options.getElement,
          descriptionId: options.descriptionId,
          getDescription: options.getDescription,
          getAnnouncement: options.getAnnouncement,
          getName: options.getName,
          onDescribedChange: (exists) => {
            described.set(exists);
          },
          delay: options.delay,
        });
        announcer.update(loading);
      });
    },
  });

  inject(DestroyRef).onDestroy(() => announcer?.destroy());

  return described.asReadonly();
}
