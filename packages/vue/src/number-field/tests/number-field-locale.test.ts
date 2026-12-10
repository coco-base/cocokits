// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { defineComponent, h, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { mountView } from '../../internal/tests/mount-helpers';
import { input, numberField } from './fixtures';

afterEach(cleanup);

const withApp = (locale: string, content: () => VNode): VNode =>
  h(
    defineComponent({
      setup() {
        provideConfig({ locale });
        return content;
      },
    }),
  );

describe('NumberField locale', () => {
  it('uses the app-wide locale, and the prop wins over it', () => {
    mountView(() => withApp('de-DE', () => numberField({ defaultValue: 1234.5 })));
    expect(input().value).toBe('1.234,5');
    cleanup();
    mountView(() => withApp('de-DE', () => numberField({ defaultValue: 1234.5, locale: 'en-US' })));
    expect(input().value).toBe('1,234.5');
  });

  it('writes and reads locale digits (fa-IR)', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ defaultValue: 12, locale: 'fa-IR', 'onUpdate:modelValue': onUpdate }));
    expect(input().value).toBe('۱۲');
    await userEvent.click(input());
    await userEvent.clear(input());
    await userEvent.type(input(), '۳۴');
    await userEvent.tab();
    expect(onUpdate).toHaveBeenCalledWith(34);
  });

  it('commits a percent as a fraction', async () => {
    const onUpdate = vi.fn();
    mountView(() => numberField({ formatOptions: { style: 'percent' }, 'onUpdate:modelValue': onUpdate }));
    await userEvent.click(input());
    await userEvent.type(input(), '50%');
    await userEvent.tab();
    expect(onUpdate).toHaveBeenCalledWith(0.5);
  });
});
