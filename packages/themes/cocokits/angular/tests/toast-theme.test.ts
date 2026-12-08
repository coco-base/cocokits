import { Component, inject } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckTheme } from '@cocokits/angular-core';
import { CckToast, provideCckToast } from '@cocokits/angular/toast';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { placement } = cocokitsThemeConfig.components.toast;

/** The service makes the viewport; there is no themed directive to write. */
@Component({ selector: 'toast-host', template: '' })
class ToastHost {
  readonly service = inject(CckToast);
}

beforeEach(() => {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = vi.fn();
});
afterEach(() => {
  document.body.innerHTML = '';
});

const read = (): string | null | undefined =>
  document.querySelector('.cck-toast__viewport')?.getAttribute('data-placement');

describe('the Toast placement of the Angular theme (D3)', () => {
  it.each(placement.values)('shows the provideCckTheme override %s', async (value) => {
    await render(ToastHost, {
      providers: [provideCckToast(), provideCckTheme(cocokitsThemeConfig, { toast: { placement: value } })],
    });
    expect(read()).toBe(value);
  });

  it('shows the default when there is no override', async () => {
    await render(ToastHost, { providers: [provideCckToast(), provideCckTheme(cocokitsThemeConfig)] });
    expect(placement.default).toBe('bottom-end');
    expect(read()).toBe('bottom-end');
  });

  it('renders no data-placement without a theme', async () => {
    await render(ToastHost, { providers: [provideCckToast()] });
    expect(document.querySelector('.cck-toast__viewport')).not.toBeNull();
    expect(read()).toBeNull();
  });
});
