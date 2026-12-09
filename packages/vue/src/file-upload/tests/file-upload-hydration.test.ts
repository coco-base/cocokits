// @vitest-environment jsdom
import { createSSRApp, nextTick, type App } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { field, upload, zoneUpload } from './fixtures';

let app: App | undefined;

afterEach(() => {
  app?.unmount();
  app = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

/** The ids hydration must keep. The Label drops its `for` once its control reports as a group. */
const idsOf = (container: Element): string[] => [...container.querySelectorAll('[id]')].map((el) => el.id);

const makeApp = (): App =>
  createSSRApp(
    view(() => [
      field({ id: 'one', required: true }, { name: 'a' }),
      upload({ multiple: true }),
      zoneUpload({ accept: 'image/*' }),
    ]),
  );

describe('File upload hydration', () => {
  it('hydrates the server markup without a mismatch or a warning, keeping the ids', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp());
    const ids = idsOf(container);
    const inputs = container.querySelectorAll('input[type="file"]').length;

    app = makeApp();
    app.mount(container);
    await nextTick();
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        resolve(undefined);
      });
    });

    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(idsOf(container)).toEqual(ids);
    for (const el of container.querySelectorAll('[aria-labelledby], [aria-describedby]')) {
      const refs = `${el.getAttribute('aria-labelledby') ?? ''} ${el.getAttribute('aria-describedby') ?? ''}`.split(
        ' ',
      );
      for (const ref of refs.filter(Boolean)) expect(container.querySelector(`[id="${ref}"]`), ref).not.toBeNull();
    }
    expect(container.querySelectorAll('input[type="file"]')).toHaveLength(inputs);
    expect(container.querySelectorAll('.cck-file-upload__dropzone')).toHaveLength(1);
  });
});
