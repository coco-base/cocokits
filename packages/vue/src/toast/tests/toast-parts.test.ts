// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';
import {
  ToastClose,
  ToastDescription,
  ToastIcon,
  ToastProvider,
  ToastRoot,
  ToastTitle,
  ToastViewport,
  useToastManager,
} from '../index';
import {
  flush,
  managerProbe,
  mountView,
  resetToastBrowser,
  roots,
  stack,
  stubToastBrowser,
  viewportElement,
  type Handle,
} from './fixtures';

const handle = {} as Handle;
beforeEach(() => {
  stubToastBrowser();
  vi.useFakeTimers();
});
afterEach(resetToastBrowser);

async function open(options: Parameters<Handle['manager']['add']>[0]): Promise<HTMLElement> {
  handle.manager.add(options);
  await flush(20);
  return roots()[0];
}

describe('Toast default layout', () => {
  it('draws the viewport with its role, label and tab stop in the toast layer', async () => {
    stack(handle);
    await flush(20);
    const viewport = viewportElement();
    expect(viewport.getAttribute('role')).toBe('region');
    expect(viewport.getAttribute('aria-label')).toBe('Notifications (F8)');
    expect(viewport.getAttribute('tabindex')).toBe('-1');
    expect(viewport.parentElement?.querySelectorAll('[role="status"]')).toHaveLength(2);
    expect(viewport.closest('[popover]')).not.toBeNull();
  });

  it('draws title, description, action and close in that order, with the ids and ARIA of the anatomy', async () => {
    stack(handle);
    await flush(20);
    const root = await open({
      id: 'a',
      title: 'Saved',
      description: 'Your changes are saved.',
      actionProps: { label: 'Undo' },
    });
    expect([...root.children].map((child) => child.className)).toEqual([
      'cck-toast__title',
      'cck-toast__description',
      'cck-toast__action',
      'cck-toast__close',
    ]);
    expect(root.getAttribute('role')).toBe('dialog');
    expect(root.getAttribute('aria-modal')).toBe('false');
    expect(root.getAttribute('tabindex')).toBe('0');
    expect(root.getAttribute('data-state')).toBe('open');
    expect(root.getAttribute('aria-labelledby')).toBe('a-title');
    expect(root.getAttribute('aria-describedby')).toBe('a-description');
    expect(root.querySelector('.cck-toast__title')?.id).toBe('a-title');
    expect(root.querySelector('.cck-toast__description')?.id).toBe('a-description');
    expect(root.querySelector('.cck-toast__action')?.textContent).toBe('Undo');
    expect(root.querySelector('.cck-toast__action')?.getAttribute('type')).toBe('button');
    const close = root.querySelector('.cck-toast__close');
    expect(close?.getAttribute('type')).toBe('button');
    expect(close?.getAttribute('aria-label')).toBe('Close');
    expect(close?.querySelector('svg, [data-icon], use')).not.toBeNull();
  });

  it('labels the root by the description when there is no title, and has no action part without an action', async () => {
    stack(handle);
    await flush(20);
    const root = await open({ id: 'b', description: 'Link copied' });
    expect(root.getAttribute('aria-labelledby')).toBe('b-description');
    expect(root.hasAttribute('aria-describedby')).toBe(false);
    expect(root.querySelector('.cck-toast__title')).toBeNull();
    expect(root.querySelector('.cck-toast__action')).toBeNull();
  });

  it('sets data-type only for a toast with a type', async () => {
    stack(handle);
    await flush(20);
    await open({ id: 'c', description: 'Plain' });
    await open({ id: 'd', description: 'Done', type: 'success' });
    const [typed, plain] = roots();
    expect(typed.getAttribute('data-type')).toBe('success');
    expect(plain.hasAttribute('data-type')).toBe(false);
  });
});

describe('Toast empty texts', () => {
  it.each([
    { options: { title: '', description: 'Text' }, parts: ['cck-toast__description'], labelledBy: 'e-description' },
    { options: { title: 'Name', description: '' }, parts: ['cck-toast__title'], labelledBy: 'e-title' },
    { options: { title: '', description: '' }, parts: [], labelledBy: null },
  ])('leaves a part out for an empty text: $options', async ({ options, parts, labelledBy }) => {
    stack(handle);
    await flush(20);
    const root = await open({ id: 'e', ...options });
    expect([...root.children].map((child) => child.className)).toEqual([...parts, 'cck-toast__close']);
    expect(root.getAttribute('aria-labelledby')).toBe(labelledBy);
    expect(root.hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('Toast icon', () => {
  it('draws the icon first, hidden from screen readers, only for a toast with an icon', async () => {
    stack(handle);
    await flush(20);
    await open({ id: 'p', description: 'Plain' });
    const withIcon = await open({ id: 'i', description: 'Done', icon: 'check' });
    const [iconed, plain] = roots();
    expect(iconed).toBe(withIcon);
    expect(plain.querySelector('.cck-toast__icon')).toBeNull();
    const icon = iconed.firstElementChild as HTMLElement;
    expect(icon.className).toBe('cck-toast__icon');
    expect(icon.tagName).toBe('SPAN');
    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.hasAttribute('role')).toBe(false);
    expect(icon.querySelector('svg, [data-icon], use')).not.toBeNull();
  });

  it('shows the content the author gives instead of the icon of the toast', async () => {
    const own = {} as Handle;
    stack(own, {
      content: () => [
        h(
          defineComponent({
            setup: () => () =>
              h(ToastRoot, { toast: { id: 'o', open: true, limited: false, icon: 'check' } }, () => [
                h(ToastIcon, null, () => 'ico'),
              ]),
          }),
        ),
      ],
    });
    await flush(20);
    own.manager.add({ id: 'o', description: 'x', icon: 'check' });
    await flush(20);
    expect(roots()[0].querySelector('.cck-toast__icon')?.textContent).toBe('ico');
  });
});

describe('Toast limit', () => {
  it('limits the oldest toasts with data-limited, hidden and inert', async () => {
    stack(handle, { provider: { limit: 2 } });
    await flush(20);
    for (const id of ['1', '2', '3']) handle.manager.add({ id, description: id });
    await flush(20);
    const [newest, middle, oldest] = roots();
    expect([newest, middle].map((root) => root.hasAttribute('data-limited'))).toEqual([false, false]);
    expect(oldest.hasAttribute('data-limited')).toBe(true);
    expect(oldest.hasAttribute('hidden')).toBe(true);
    expect(oldest.hasAttribute('inert')).toBe(true);
    expect(newest.hasAttribute('hidden')).toBe(false);
    expect(newest.hasAttribute('inert')).toBe(false);
  });
});

describe('Toast parts with content', () => {
  it('draws the Roots the author writes, and a Close that keeps its own aria-label', async () => {
    const own = {} as Handle;
    stack(own, { content: () => [h(ToastList)] });
    await flush(20);
    own.manager.add({ id: 'x', title: 'Hello', description: 'World' });
    await flush(20);
    const [root] = roots();
    expect(root.querySelector('.cck-toast__title')?.textContent).toBe('Hello');
    expect(root.querySelector('.cck-toast__description')?.textContent).toBe('World');
    expect(root.querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Dismiss');
    expect(root.querySelector('.cck-toast__close')?.textContent).toBe('x');
    expect(root.getAttribute('aria-labelledby')).toBe('x-title');
    expect(root.getAttribute('aria-describedby')).toBe('x-description');
  });

  it('lets the own aria-label of the viewport and the close button win over labels, and takes labels again without it', async () => {
    const own = ref<string | null | undefined>('own');
    const labels = { viewport: () => 'Messages', close: 'Shut' };
    const OwnClose = defineComponent({
      setup() {
        const { toasts } = useToastManager();
        return () =>
          toasts.value.map((toast) =>
            h(ToastRoot, { key: toast.id, toast }, () => h(ToastClose, { 'aria-label': own.value })),
          );
      },
    });
    mountView(() =>
      h(ToastProvider, null, () => [
        managerProbe(handle),
        h(ToastViewport, { labels, 'aria-label': own.value }, () => h(OwnClose)),
      ]),
    );
    await flush(20);
    const root = await open({ id: 'z', title: 'Hello' });
    const names = (): (string | null | undefined)[] =>
      [viewportElement(), root.querySelector('.cck-toast__close')].map((element) =>
        element?.getAttribute('aria-label'),
      );
    expect(names()).toEqual(['own', 'own']);
    own.value = 'changed';
    await nextTick();
    expect(names()).toEqual(['changed', 'changed']);
    own.value = undefined;
    await nextTick();
    expect(names()).toEqual(['Messages', 'Shut']);
    for (const none of ['', null]) {
      own.value = none;
      await nextTick();
      expect(names()).toEqual(['Messages', 'Shut']);
    }
  });

  it('lets the own ids of the root win over the title and the description, and takes the parts again without them', async () => {
    const own = ref<string | null | undefined>();
    const OwnRoot = defineComponent({
      setup() {
        const { toasts } = useToastManager();
        return () =>
          toasts.value.map((toast) =>
            h(ToastRoot, { key: toast.id, toast, 'aria-labelledby': own.value, 'aria-describedby': own.value }, () => [
              h(ToastTitle),
              h(ToastDescription),
            ]),
          );
      },
    });
    stack(handle, { content: () => [h(OwnRoot)] });
    await flush(20);
    const root = await open({ id: 'o', title: 'Saved', description: 'Done' });
    for (const value of [undefined, 'own', '', 'changed', null]) {
      own.value = value;
      await nextTick();
      expect([root.getAttribute('aria-labelledby'), root.getAttribute('aria-describedby')]).toEqual(
        value ? [value, value] : ['o-title', 'o-description'],
      );
    }
  });

  it('shows the text a part is given instead of the text of the toast', async () => {
    const own = {} as Handle;
    stack(own, { content: () => [h(ToastList, { text: 'Custom' })] });
    await flush(20);
    own.manager.add({ id: 'y', description: 'Plain' });
    await flush(20);
    expect(roots()[0].querySelector('.cck-toast__description')?.textContent).toBe('Custom');
    expect(roots()[0].getAttribute('aria-labelledby')).toBe('y-description');
  });
});

const ToastList = defineComponent({
  props: { text: { type: String, default: undefined } },
  setup(props) {
    const { toasts } = useToastManager();
    return () =>
      toasts.value.map((toast) =>
        h(ToastRoot, { key: toast.id, toast }, () => [
          h(ToastTitle),
          props.text ? h(ToastDescription, null, () => props.text) : h(ToastDescription),
          h(ToastClose, { 'aria-label': 'Dismiss' }, () => 'x'),
        ]),
      );
  },
});
