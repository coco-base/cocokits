'use client';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createLoadingAnnouncer, type LoadingAnnouncer } from '@cocokits/cdk/async-data';

/** Options of {@link useLoadingAnnouncer}. */
export interface UseLoadingAnnouncerOptions {
  /**
   * Ref of the control that is loading. The description belongs to it, and the loading is announced only while it or an
   * element inside it has the focus.
   */
  readonly ref: RefObject<Element | null>;
  /** Whether the control is loading now. */
  readonly loading: boolean;
  /** The id of the hidden description. Add it to `aria-describedby` of the control while the hook returns `true`. */
  readonly descriptionId: string;
  /** The text of the description, such as "Loading…". */
  readonly description: string;
  /**
   * Returns the text to announce, such as "City: loading". `name` is the name of the control, or an empty text when it
   * has none.
   */
  readonly announcement: (name: string) => string;
  /**
   * The name of the control for the announcement.
   * @defaultValue The name read from the control: `aria-labelledby`, `aria-label`, a table caption or its labels.
   */
  readonly name?: string | undefined;
  /**
   * How long loading lasts before it is announced, in milliseconds. It is read when loading starts.
   * @defaultValue 1000
   */
  readonly delay?: number | undefined;
}

/**
 * Tells a screen reader that a control is loading, with `createLoadingAnnouncer` of `@cocokits/cdk/async-data`: a hidden
 * description while it loads, and one announcement when loading takes long and the focus is in the control.
 *
 * It writes no attributes. Set `aria-busy` on the control while it is loading, and add `descriptionId` to its
 * `aria-describedby` while the hook returns `true`. Nothing exists on the server or before mount.
 *
 * The texts are read from the latest render, so an inline `announcement` starts nothing again.
 *
 * @param options - The control, whether it is loading, and the texts.
 * @returns Whether the description exists.
 */
export function useLoadingAnnouncer(options: UseLoadingAnnouncerOptions): boolean {
  const { ref, loading, descriptionId } = options;
  const [described, setDescribed] = useState(false);
  const instance = useRef<LoadingAnnouncer | null>(null);
  const latest = useRef(options);

  useLayoutEffect(() => {
    latest.current = options;
  });

  useLayoutEffect(() => {
    const announcer = createLoadingAnnouncer({
      getElement: () => ref.current,
      descriptionId,
      getDescription: () => latest.current.description,
      getAnnouncement: (name) => latest.current.announcement(name),
      // Getters: the announcer reads these two when it needs them, and both can change or be left out later.
      get getName() {
        const { name } = latest.current;
        return name === undefined ? undefined : () => name;
      },
      get delay() {
        return latest.current.delay;
      },
      onDescribedChange: setDescribed,
    });
    instance.current = announcer;
    return () => {
      announcer.destroy();
      instance.current = null;
      // `destroy` does not report it, and the component can stay alive.
      setDescribed(false);
    };
  }, [ref, descriptionId]);

  // After every render: it reads a changed description, and it finds a control that was rendered later.
  useLayoutEffect(() => {
    instance.current?.update(loading);
  });

  return described;
}
