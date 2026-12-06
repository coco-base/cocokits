import {
  Component,
  InjectionToken,
  destroyPlatform,
  provideZonelessChangeDetection,
  type ApplicationRef,
  type Provider,
  type Signal,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { injectComponentConfig, injectLocale, provideCckConfig, provideComponentConfig } from '../src/index';

interface FixtureConfig {
  readonly a?: string | undefined;
}

declare module '../src/config' {
  interface CckGlobalConfig {
    hydration?: FixtureConfig | undefined;
  }
}

const TOKEN = new InjectionToken<FixtureConfig | Signal<FixtureConfig>>('HYDRATION_CONFIG');
const providers: Provider[] = [provideCckConfig({ locale: 'de-DE', hydration: { a: 'app' } })];

@Component({
  selector: 'app-root',
  providers: [provideComponentConfig(TOKEN, { a: 'component' })],
  template: `<p>{{ locale() }}|{{ config().a }}</p>`,
})
class Root {
  protected readonly locale = injectLocale();
  protected readonly config = injectComponentConfig('hydration', TOKEN, { a: 'default' });
}

const PAGE = '<html><head></head><body><app-root></app-root></body></html>';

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
          {
            providers: [
              provideZonelessChangeDetection(),
              provideClientHydration(),
              provideServerRendering(),
              ...providers,
            ],
          },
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

describe('config and locale with server rendering', () => {
  let app: ApplicationRef | undefined;
  afterEach(() => {
    app?.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('renders the same text on the server and after hydration, with no warning', async () => {
    const html = await renderOnServer();
    const body = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
    expect(body).toContain('de-DE|component');
    document.body.innerHTML = body;
    const problems: unknown[][] = [];
    vi.spyOn(console, 'error').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'warn').mockImplementation((...args) => problems.push(args));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    destroyPlatform();
    app = await bootstrapApplication(Root, {
      providers: [provideZonelessChangeDetection(), provideClientHydration(), ...providers],
    });
    await app.whenStable();
    expect(document.querySelector('p')?.textContent).toBe('de-DE|component');
    expect(problems).toEqual([]);
  });
});
