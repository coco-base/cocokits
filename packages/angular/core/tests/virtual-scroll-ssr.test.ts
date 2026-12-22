// @vitest-environment node
import { Component, destroyPlatform, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { describe, expect, it } from 'vitest';
import { injectVirtualScroll } from '../src/index';

const created: string[] = [];

@Component({
  selector: 'app-root',
  template: `
    <div class="box">
      @for (index of list.renderedWindow().indexes; track index) {
        <p class="item">{{ index }}</p>
      }
    </div>
  `,
})
class Root {
  readonly list = injectVirtualScroll({
    getScrollElement: () => {
      created.push('getScrollElement');
      return null;
    },
    getCount: () => 1000,
    itemSize: 20,
    overscan: 1,
    initialViewportSize: 100,
    getKeptIndexes: () => [500],
  });
}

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
      { document: '<html><head></head><body><app-root></app-root></body></html>' },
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

describe('injectVirtualScroll on the server', () => {
  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the first window, the kept index included, and creates no cdk instance', async () => {
    const html = await renderOnServer();
    const items = [...html.matchAll(/<p class="item"[^>]*>(\d+)<\/p>/g)].map((match) => Number(match[1]));
    expect(items).toEqual([0, 1, 2, 3, 4, 5, 500]);
    expect(created).toEqual([]);
  });
});
