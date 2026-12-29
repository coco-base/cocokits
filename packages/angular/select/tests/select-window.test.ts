import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CckSelectImports } from '../index';
import { must, nextTask } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

@Component({
  imports: [...CckSelectImports],
  template: `
    <cck-select
      [filter]="filter()"
      aria-label="Dish"
      (touch)="log.push('blur')"
      (openedChange)="log.push('open ' + $event)"
      (selectionChange)="log.push('value ' + $event.value)"
    >
      @if (filter()) {
        <cck-select-header><input cckSelectSearch aria-label="Find a dish" /></cck-select-header>
      }
      <cck-select-option value="Pizza">A Pizza</cck-select-option>
    </cck-select>
  `,
})
class Host {
  readonly filter = signal(true);
  readonly log: string[] = [];
}

it.each([
  ['open', true],
  ['open', false],
  ['closed', true],
  ['closed', false],
] as const)('keeps its value and its list when the window is left, %s shadow root, filter %s', async (mode, filter) => {
  const { fixture } = await render(Host);
  const root = document.body.appendChild(document.createElement('div')).attachShadow({ mode });
  root.append(fixture.nativeElement as HTMLElement);
  const { log } = fixture.componentInstance;
  fixture.componentInstance.filter.set(filter);
  await fixture.whenStable();
  must(root.querySelector<HTMLElement>('button')).click();
  await fixture.whenStable();
  await nextTask(60);
  const focused = must(root.activeElement);
  expect(focused.localName).toBe(filter ? 'input' : 'button');
  log.length = 0;
  focused.dispatchEvent(new FocusEvent('blur'));
  focused.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
  await nextTask(60);
  await fixture.whenStable();
  expect(log.filter((report) => report !== 'blur')).toEqual([]);
  expect(must(root.querySelector('button')).getAttribute('aria-expanded')).toBe('true');
});
