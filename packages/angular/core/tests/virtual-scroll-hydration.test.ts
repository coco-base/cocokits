import { Component, destroyPlatform, input, provideZonelessChangeDetection, type ApplicationRef } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { injectVirtualScroll } from '../src/index';
import { must } from './queries';

@Component({
  selector: 'app-list',
  template: `
    <div class="box">
      @for (index of list.renderedWindow().indexes; track index) {
        <p class="item">{{ items()[index] }}</p>
      }
    </div>
  `,
})
class List {
  readonly items = input.required<readonly number[]>();
  readonly list = injectVirtualScroll({
    getScrollElement: () => document.querySelector<HTMLElement>('.box'),
    getCount: () => this.items().length,
    itemSize: 20,
    overscan: 1,
    initialViewportSize: 100,
  });
}

@Component({ selector: 'app-root', imports: [List], template: `<app-list [items]="data" />` })
class Root {
  readonly data = Array.from({ length: 1000 }, (_, index) => index);
}

const PAGE = '<html><head></head><body><app-root></app-root></body></html>';

/** Renders on the server; the dev-mode renderer needs `ngDevMode` off and the DOM globals restored. */
async function renderOnServer(): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          Root,
          { providers: [provideZonelessChangeDetection(), provideClientHydration(), provideServerRendering()] },
          context,
        ),
      { document: PAGE },
    );
  } finally {
    flags.ngDevMode = devMode;
    for (const [name, before] of Object.entries(globalsBefore)) {
      if (Object.getOwnPropertyDescriptor(globalThis, name)?.value !== before.value) {
        Object.defineProperty(globalThis, name, before);
      }
    }
  }
}

describe('injectVirtualScroll hydration', () => {
  let app: ApplicationRef | undefined;

  afterEach(() => {
    app?.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('hydrates the server window without a mismatch and keeps the same items', async () => {
    const html = await renderOnServer();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const served = Array.from(document.querySelectorAll('.item'), (item) => item.textContent);
    expect(served).toEqual(['0', '1', '2', '3', '4', '5']);
    const problems: unknown[][] = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'warn').mockImplementation((...args) => problems.push(args));
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => logs.push(args));

    destroyPlatform();
    app = await bootstrapApplication(Root, {
      providers: [provideZonelessChangeDetection(), provideClientHydration()],
    });
    await app.whenStable();

    expect(logs.some(([message]) => String(message).startsWith('Angular hydrated'))).toBe(true);
    expect(problems).toEqual([]);
    const items = must(document.querySelector('app-root')).querySelectorAll('.item');
    expect(Array.from(items, (item) => item.textContent)).toEqual(served);
  });
});
