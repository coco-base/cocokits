import {
  Component,
  destroyPlatform,
  provideZonelessChangeDetection,
  type ApplicationRef,
  type EnvironmentProviders,
  type Provider,
  type Type,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckSliderImports } from '../index';
import { must } from './slider-fixtures';

@Component({
  selector: 'app-root',
  imports: [CckSliderImports],
  template: `
    <cck-slider aria-label="Volume" [value]="volume"
      ><input cckSliderThumb /><output cckSliderValue></output
    ></cck-slider>
    <cck-slider aria-label="Price" [value]="[20, 80]" orientation="vertical">
      <input cckSliderStartThumb />
      <input cckSliderEndThumb />
    </cck-slider>
    <cck-slider aria-label="Level" [value]="50" showTickMarks [step]="25"><input cckSliderThumb /></cck-slider>
    <cck-slider aria-label="Range" [value]="[20, 60]">
      <cck-slider-mark [value]="25">Quarter</cck-slider-mark>
      <cck-slider-mark [value]="50">Half</cck-slider-mark>
      <input cckSliderStartThumb />
      <input cckSliderEndThumb />
    </cck-slider>
  `,
})
class Root {
  protected readonly volume = 25;
}

@Component({
  selector: 'app-root',
  imports: [CckSliderImports],
  template: `<cck-slider aria-label="Volume" step="0"><input [attr.data-step]="step" cckSliderThumb /></cck-slider>`,
})
class BadStepRoot {
  protected readonly step = 0;
}

const page = '<html><head></head><body><app-root></app-root></body></html>';
type AnyProvider = Provider | EnvironmentProviders;
const providers = (...extra: AnyProvider[]): AnyProvider[] => [provideZonelessChangeDetection(), ...extra];

async function renderOnServer(root: Type<unknown> = Root, inDevMode = false): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  if (!inDevMode) flags.ngDevMode = false;
  try {
    return await renderApplication(
      (context) =>
        bootstrapApplication(
          root,
          { providers: providers(provideClientHydration(), provideServerRendering()) },
          context,
        ),
      { document: page },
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

function bootstrapOnClient(hydrate: boolean, root: Type<unknown> = Root): ReturnType<typeof bootstrapApplication> {
  destroyPlatform();
  return bootstrapApplication(root, { providers: providers(...(hydrate ? [provideClientHydration()] : [])) });
}

/** Markup without the bookkeeping Angular adds; the server serializes the value property as an attribute. */
const normalized = (root: Element): string =>
  root.innerHTML.replace(/\s+(?:ngh|jsaction|value)="[^"]*"/g, '').replace(/<!--[^>]*-->/g, '');

describe('Slider server render and hydration (criterion 13)', () => {
  const apps: ApplicationRef[] = [];
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('logs no dev warning on the server and logs it once in the browser', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const stepWarnings = (): unknown[] => warn.mock.calls.filter(([message]) => String(message).includes('step'));
    await renderOnServer(BadStepRoot, true);
    expect(stepWarnings()).toHaveLength(0);

    document.body.innerHTML = '<app-root></app-root>';
    const app = await bootstrapOnClient(false, BadStepRoot);
    apps.push(app);
    await app.whenStable();
    expect(stepWarnings()).toHaveLength(1);
  });

  it('renders positioned HTML on the server and hydrates without a mismatch', async () => {
    const html = await renderOnServer();
    expect(html).toContain('--slider-thumb-position: 25%');
    expect(html).toContain('--slider-range-start: 20%');
    expect(html).toContain('--slider-range-end: 80%');
    expect(html).toContain('--slider-mark-position: 75%');
    expect(html).toContain('Quarter');
    expect(html).toContain('data-in-range');

    document.body.innerHTML = '<app-root></app-root>';
    const reference = await bootstrapOnClient(false);
    await reference.whenStable();
    const first = normalized(must(document.querySelector('app-root')));
    reference.destroy();

    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    const problems: unknown[][] = [];
    for (const method of ['error', 'warn'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        problems.push(args);
      });
    }
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => {
      logs.push(args);
    });
    const app = await bootstrapOnClient(true);
    apps.push(app);
    await app.whenStable();

    expect(logs.some(([message]) => String(message).startsWith('Angular hydrated'))).toBe(true);
    expect(normalized(must(document.querySelector('app-root')))).toBe(first);
    expect(problems).toEqual([]);
  });
});
