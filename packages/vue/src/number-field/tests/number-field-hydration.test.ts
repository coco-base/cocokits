// @vitest-environment jsdom
import { createSSRApp, nextTick, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { inField, numberField } from './fixtures';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const makeApp = (): App =>
  createSSRApp(
    view(() => [
      inField({ id: 'one', required: true }, { defaultValue: 3, name: 'a' }),
      numberField({ defaultValue: 1234.5, locale: 'de-DE', formatOptions: { style: 'currency', currency: 'EUR' } }),
      numberField({ defaultValue: 12, locale: 'fa-IR' }),
      numberField(),
    ]),
  );

describe('NumberField hydration', () => {
  it('hydrates the server markup without a mismatch or a warning, keeping the text', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp());
    const texts = [...container.querySelectorAll('input.cck-number-field__input')].map((el) =>
      el.getAttribute('value'),
    );

    app = makeApp();
    app.mount(container);
    await nextTick();

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(
      [...container.querySelectorAll<HTMLInputElement>('input.cck-number-field__input')].map((el) => el.value),
    ).toEqual(texts.map((text) => text ?? ''));
    expect(container.querySelector('.cck-form-field')?.hasAttribute('data-filled')).toBe(true);
  });
});
