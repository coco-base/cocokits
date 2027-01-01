import { onActivated, onDeactivated, onScopeDispose, ref, watchEffect, type Ref } from 'vue';
import { createLoadingAnnouncer, type LoadingAnnouncer } from '@cocokits/cdk/async-data';

/** Options of {@link useLoadingAnnouncer}. */
export interface UseLoadingAnnouncerOptions {
  /**
   * Returns the control that is loading, or `null` while it is not rendered. Read a template ref here, so the
   * description comes when the control does. The loading is announced only while the control or an element inside it has
   * the focus.
   */
  readonly getElement: () => Element | null;
  /** Returns whether the control is loading now. */
  readonly getLoading: () => boolean;
  /** The id of the hidden description. Add it to `aria-describedby` of the control while the returned ref is `true`. */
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
 * `aria-describedby` while the returned ref is `true`. Nothing exists on the server or before mount, and nothing stays
 * while a `<KeepAlive>` has put the component away.
 *
 * @param options - How to read the control, whether it is loading, and the texts.
 * @returns Whether the description exists.
 */
export function useLoadingAnnouncer(options: UseLoadingAnnouncerOptions): Readonly<Ref<boolean>> {
  const described = ref(false);
  /** Whether the component is in the page. A `<KeepAlive>` takes it out and puts it back. */
  const isShown = ref(true);
  let announcer: LoadingAnnouncer | undefined;

  const stop = (): void => {
    announcer?.destroy();
    announcer = undefined;
    // `destroy` does not report it, and the component can stay alive.
    described.value = false;
  };

  // `post` runs after mount and never on the server. `update` reads the control and the description, so this runs again
  // when the control is rendered later and when the text changes.
  watchEffect(
    () => {
      if (!isShown.value) return;
      announcer ??= createLoadingAnnouncer({
        getElement: options.getElement,
        descriptionId: options.descriptionId,
        getDescription: options.getDescription,
        getAnnouncement: options.getAnnouncement,
        // Getters: the announcer reads these two when it needs them, and both can change or be left out later.
        get getName() {
          return options.getName;
        },
        get delay() {
          return options.delay;
        },
        onDescribedChange: (exists) => {
          described.value = exists;
        },
      });
      announcer.update(options.getLoading());
    },
    { flush: 'post' },
  );
  onDeactivated(() => {
    isShown.value = false;
    stop();
  });
  onActivated(() => {
    isShown.value = true;
  });
  onScopeDispose(stop);

  return described;
}
