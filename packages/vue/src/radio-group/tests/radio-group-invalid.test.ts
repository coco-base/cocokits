// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { createSSRApp, h, nextTick, ref, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { groupView, mountView, type GroupViewOptions } from './fixtures';

afterEach(cleanup);

/** One row: the props of the group, and whether the invalid state shows (radio-10). */
interface Row {
  readonly name: string;
  readonly group: Record<string, unknown>;
  readonly invalid: boolean;
}

const ROWS: readonly Row[] = [
  { name: 'required, touched, no value', group: { required: true, touched: true }, invalid: true },
  {
    name: 'required, touched, an empty value',
    group: { required: true, touched: true, modelValue: '' },
    invalid: true,
  },
  { name: 'required, touched, a value', group: { required: true, touched: true, defaultValue: 'pro' }, invalid: false },
  { name: 'required, not touched, no value', group: { required: true }, invalid: false },
  { name: 'touched, not required, no value', group: { touched: true }, invalid: false },
  { name: 'nothing set', group: {}, invalid: false },
];

const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-radio-group');
  if (!element) throw new Error('No radio group rendered.');
  return element;
};

describe('RadioGroup touched (radio-10)', () => {
  it.each(ROWS)('$name: invalid is $invalid in the browser', ({ group, invalid }) => {
    mountView(groupView({ group }));
    expect(root().getAttribute('aria-invalid')).toBe(invalid ? 'true' : null);
    expect(root().hasAttribute('data-invalid')).toBe(invalid);
  });

  it.each(ROWS)('$name: invalid is $invalid on the server', async ({ group, invalid }) => {
    const options: GroupViewOptions = { group };
    const html = await renderToString(createSSRApp({ render: groupView(options) }));
    const tag = /<div\b[^>]*role="radiogroup"[^>]*>/.exec(html)?.[0] ?? '';
    expect(tag.includes('aria-invalid="true"')).toBe(invalid);
    expect(/\sdata-invalid(?=[\s>=])/.test(tag)).toBe(invalid);
  });
});

describe('RadioGroup touched by the user', () => {
  const group = groupView({ group: { required: true } });
  const view = (): VNode => h('form', null, group());

  it('becomes touched when the focus leaves the group, not while the focus is in it', async () => {
    const user = userEvent.setup();
    mountView(view);
    await user.tab();
    await user.tab();
    expect(root().contains(document.activeElement)).toBe(true);
    expect(root().hasAttribute('data-invalid')).toBe(false);
    await user.tab();
    expect(document.activeElement?.textContent).toBe('after');
    expect(root().getAttribute('aria-invalid')).toBe('true');
    expect(root().hasAttribute('data-invalid')).toBe(true);
  });

  it('clears touched on a form reset', async () => {
    const user = userEvent.setup();
    mountView(view);
    await user.tab();
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    document.querySelector('form')?.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });
});

const stopSubmit = (event: Event): void => {
  event.preventDefault();
};

describe('RadioGroup submitted and blur', () => {
  it('shows the invalid state after a submit of a novalidate form with no touch, and clears it on reset', async () => {
    const group = groupView({ group: { required: true } });
    mountView(() => h('form', { novalidate: true, onSubmit: stopSubmit }, group()));
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(false);
    document.querySelector('form')?.requestSubmit();
    await nextTick();
    expect(root().getAttribute('aria-invalid')).toBe('true');
    document.querySelector('form')?.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });

  it('emits blur once when the focus leaves the group, not while it moves inside', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    mountView(groupView({ group: { required: true, touched: false, onBlur } }));
    await user.tab();
    await user.tab();
    expect(root().contains(document.activeElement)).toBe(true);
    expect(onBlur).not.toHaveBeenCalled();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onBlur.mock.calls[0]?.[0]).toBeInstanceOf(FocusEvent);
  });

  it('hides the error when the owner passes touched and submitted back to false with the value unchanged', async () => {
    const touched = ref(true);
    const submitted = ref(true);
    const group = groupView({
      group: {
        required: true,
        modelValue: null,
        get touched() {
          return touched.value;
        },
        get submitted() {
          return submitted.value;
        },
      },
    });
    mountView(() => h('form', { novalidate: true, onSubmit: stopSubmit }, group()));
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    touched.value = false;
    submitted.value = false;
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(false);
    expect(root().hasAttribute('aria-invalid')).toBe(false);
  });

  it('lets a passed submitted win over the submit of the form', async () => {
    const group = groupView({ group: { required: true, submitted: false } });
    mountView(() => h('form', { novalidate: true, onSubmit: stopSubmit }, group()));
    await nextTick();
    document.querySelector('form')?.requestSubmit();
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(false);
  });

  it('keeps the submit when the owner changes the value from outside', async () => {
    const value = ref<string | null>(null);
    const group = groupView({
      group: {
        required: true,
        get modelValue() {
          return value.value;
        },
        'onUpdate:modelValue': (next: string | null) => (value.value = next),
      },
    });
    mountView(() => h('form', { novalidate: true, onSubmit: stopSubmit }, group()));
    await nextTick();
    document.querySelector('form')?.requestSubmit();
    await nextTick();
    value.value = 'pro';
    await nextTick();
    value.value = null;
    await nextTick();
    await nextTick();
    expect(root().hasAttribute('data-invalid')).toBe(true);
  });

  it.each([
    { submitted: true, invalid: true },
    { submitted: false, invalid: false },
  ])('renders submitted $submitted on the server as invalid $invalid', async ({ submitted, invalid }) => {
    const html = await renderToString(createSSRApp({ render: groupView({ group: { required: true, submitted } }) }));
    const tag = /<div\b[^>]*role="radiogroup"[^>]*>/.exec(html)?.[0] ?? '';
    expect(tag.includes('aria-invalid="true"')).toBe(invalid);
  });
});
