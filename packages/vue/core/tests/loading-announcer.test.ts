// @vitest-environment jsdom
import { defineComponent, h, KeepAlive, nextTick, ref, shallowReactive, type App } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoadingAnnouncer } from '../src/index';
import { cleanUp, mountApp, renderOnServer, watchConsole } from './loading-helpers';

/** A labelled input that wires the composable as a control does. */
const City = defineComponent({
  props: {
    loading: { type: Boolean, required: true },
    description: { type: String, default: 'Loading…' },
    text: { type: String, default: 'loading' },
    name: { type: String, default: undefined },
    delay: { type: Number, default: undefined },
    /** Whether the input is rendered; the component with the composable stays. */
    input: { type: Boolean, default: true },
  },
  setup(props) {
    const element = ref<HTMLInputElement | null>(null);
    const described = useLoadingAnnouncer({
      getElement: () => element.value,
      getLoading: () => props.loading,
      descriptionId: 'city-loading',
      getDescription: () => props.description,
      getAnnouncement: (control) => `${control}: ${props.text}`,
      get getName() {
        const { name } = props;
        return name === undefined ? undefined : () => name;
      },
      get delay() {
        return props.delay;
      },
    });
    return () => [
      h('label', { for: 'city' }, 'City'),
      props.input
        ? h('input', {
            id: 'city',
            ref: element,
            'aria-busy': props.loading ? 'true' : undefined,
            'aria-describedby': described.value ? 'hint city-loading' : 'hint',
          })
        : null,
      h('button', { id: 'other' }, 'Other'),
    ];
  },
});

interface CityProps {
  loading: boolean;
  description?: string;
  text?: string;
  name?: string;
  delay?: number;
  input?: boolean;
}

const FRAME = 16;
const city = (): HTMLElement | null => document.getElementById('city');
const describedBy = (): string | null | undefined => city()?.getAttribute('aria-describedby');
const description = (): HTMLElement | null => document.getElementById('city-loading');
const regions = (): Element[] => Array.from(document.querySelectorAll('[aria-live]'));
const spoken = (): (string | null)[] => regions().map((region) => region.textContent);

/** Mounts the control. Write to the returned props to render it again. */
async function mountCity(initial: CityProps): Promise<{ readonly props: CityProps; readonly app: App }> {
  const props: CityProps = shallowReactive(initial);
  const { app } = mountApp({ render: () => h(City, { ...props }) });
  await nextTick();
  return { props, app };
}

async function wait(ms: number): Promise<void> {
  vi.advanceTimersByTime(ms);
  await nextTick();
}

beforeEach(() => {
  vi.useFakeTimers();
  watchConsole();
});
afterEach(cleanUp);

describe('useLoadingAnnouncer', () => {
  it('hydrates server markup without a description id, and describes the control after mount', async () => {
    const { container, hydrate } = await renderOnServer({ render: () => h(City, { loading: true }) });
    const serverHtml = container.innerHTML;
    expect(describedBy()).toBe('hint');
    expect(city()?.getAttribute('aria-busy')).toBe('true');
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);

    hydrate();
    // The render that hydrated has the server markup. The id comes in the next one.
    expect(container.innerHTML).toBe(serverHtml);
    await nextTick();
    expect(describedBy()).toBe('hint city-loading');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
    expect(description()?.textContent).toBe('Loading…');
    expect(spoken()).toEqual(['']);
  });

  it('describes the control only while it is loading', async () => {
    const { props } = await mountCity({ loading: false });
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    props.loading = true;
    await nextTick();
    expect(describedBy()).toBe('hint city-loading');
    expect(description()).not.toBeNull();
    props.loading = false;
    await nextTick();
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
  });

  it('says the name once after 1000 ms while the focus is in the control', async () => {
    await mountCity({ loading: true });
    city()?.focus();
    await wait(999);
    expect(spoken()).toEqual(['']);
    await wait(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
    await wait(1000);
    expect(spoken()).toEqual(['']);
    await wait(5000);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when the focus is elsewhere', async () => {
    await mountCity({ loading: true });
    document.getElementById('other')?.focus();
    expect(document.activeElement?.id).toBe('other');
    await wait(1000 + FRAME);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when loading ends before 1000 ms', async () => {
    const { props } = await mountCity({ loading: true });
    city()?.focus();
    await wait(900);
    props.loading = false;
    await nextTick();
    await wait(1000 + FRAME);
    expect(spoken()).toEqual(['']);
  });

  it('does not start the delay again for a new text, and reads the latest texts', async () => {
    const { props } = await mountCity({ loading: true });
    city()?.focus();
    await wait(600);
    Object.assign(props, { description: 'Lädt…', text: 'lädt' });
    await nextTick();
    expect(description()?.textContent).toBe('Lädt…');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
    await wait(400 + FRAME);
    expect(spoken()).toEqual(['City: lädt']);
  });

  it('says the given name, also when it comes after loading started', async () => {
    const { props } = await mountCity({ loading: true });
    city()?.focus();
    props.name = 'Town';
    await nextTick();
    await wait(1000 + FRAME);
    expect(spoken()).toEqual(['Town: loading']);
  });

  it('waits for the delay that is set when loading starts', async () => {
    const { props } = await mountCity({ loading: false });
    Object.assign(props, { loading: true, delay: 300 });
    await nextTick();
    city()?.focus();
    await wait(299);
    expect(spoken()).toEqual(['']);
    await wait(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
  });

  it('returns false while the description has no text', async () => {
    const { props } = await mountCity({ loading: true, description: '' });
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
    props.description = 'Loading…';
    await nextTick();
    expect(describedBy()).toBe('hint city-loading');
  });

  it('describes a control that is rendered after loading started', async () => {
    const { props } = await mountCity({ loading: true, input: false });
    expect(description()).toBeNull();
    props.input = true;
    await nextTick();
    expect(describedBy()).toBe('hint city-loading');
    expect(description()).not.toBeNull();
  });

  it('looks for the control after mount, so a lookup in the page finds it', async () => {
    mountApp({
      setup() {
        const described = useLoadingAnnouncer({
          getElement: city,
          getLoading: () => true,
          descriptionId: 'city-loading',
          getDescription: () => 'Loading…',
          getAnnouncement: (name) => name,
        });
        return () => h('input', { id: 'city', 'aria-describedby': described.value ? 'city-loading' : undefined });
      },
    });
    await nextTick();
    expect(describedBy()).toBe('city-loading');
    expect(description()).not.toBeNull();
  });

  it('removes the description, the region and the timers on unmount', async () => {
    const { app } = await mountCity({ loading: true });
    city()?.focus();
    await wait(FRAME);
    expect(regions()).toHaveLength(1);
    app.unmount();
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('useLoadingAnnouncer in a KeepAlive', () => {
  async function mountKept(): Promise<{
    readonly props: CityProps;
    readonly show: (shown: boolean) => Promise<void>;
  }> {
    const props: CityProps = shallowReactive({ loading: true });
    const shown = ref(true);
    mountApp({
      render: () => h(KeepAlive, null, { default: () => (shown.value ? h(City, { ...props }) : null) }),
    });
    await nextTick();
    return {
      props,
      show: async (value) => {
        shown.value = value;
        await nextTick();
      },
    };
  }

  it('leaves nothing in the page while the control is away, and starts again when it is back', async () => {
    const { show } = await mountKept();
    city()?.focus();
    await wait(900);
    expect(regions()).toHaveLength(1);
    await show(false);
    expect(city()).toBeNull();
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);

    await show(true);
    expect(describedBy()).toBe('hint city-loading');
    expect(description()?.textContent).toBe('Loading…');
    city()?.focus();
    await wait(999);
    expect(spoken()).toEqual(['']);
    await wait(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
  });

  it('describes nothing when loading ended while the control was away', async () => {
    const { props, show } = await mountKept();
    await show(false);
    props.loading = false;
    await show(true);
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
  });
});
