// @vitest-environment node
import { Component, destroyPlatform, input, provideZonelessChangeDetection, type Type } from '@angular/core';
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

/** The list gets its data by an input, as the lists of an app do. */
const listTemplate = `
  @for (index of list.renderedWindow().indexes; track index) {
    <p class="item">{{ items()[index] }}</p>
  }
`;
const optionsOf = (items: () => readonly number[]) => ({
  getScrollElement: () => null,
  getCount: () => items().length,
  itemSize: 20,
  overscan: 1,
  initialViewportSize: 100,
});

@Component({ selector: 'app-required', template: listTemplate })
class RequiredList {
  readonly items = input.required<readonly number[]>();
  readonly list = injectVirtualScroll(optionsOf(() => this.items()));
}

@Component({ selector: 'app-optional', template: listTemplate })
class OptionalList {
  readonly items = input<readonly number[]>([]);
  readonly list = injectVirtualScroll(optionsOf(() => this.items()));
}

const data = Array.from({ length: 1000 }, (_, index) => index);

@Component({ selector: 'app-root', imports: [RequiredList], template: `<app-required [items]="data" />` })
class RequiredRoot {
  readonly data = data;
}

@Component({ selector: 'app-root', imports: [OptionalList], template: `<app-optional [items]="data" />` })
class OptionalRoot {
  readonly data = data;
}

async function renderOnServer(root: Type<unknown>): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          root,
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

const itemsIn = (html: string): number[] =>
  [...html.matchAll(/<p class="item"[^>]*>(\d+)<\/p>/g)].map((match) => Number(match[1]));

describe('injectVirtualScroll on the server', () => {
  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
  });

  it('renders the first window, the kept index included, and creates no cdk instance', async () => {
    expect(itemsIn(await renderOnServer(Root))).toEqual([0, 1, 2, 3, 4, 5, 500]);
    expect(created).toEqual([]);
  });

  for (const { name, root } of [
    { name: 'a required input', root: RequiredRoot },
    { name: 'an optional input', root: OptionalRoot },
  ]) {
    it(`renders the first window of a list that gets its data by ${name}`, async () => {
      expect(itemsIn(await renderOnServer(root))).toEqual([0, 1, 2, 3, 4, 5]);
    });
  }
});
