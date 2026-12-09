// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('CckToast on the server', () => {
  // The first import compiles the entry point on a cold cache; under load that takes more than 30 s.
  it('renders nothing and returns a ref that is already dismissed', async () => {
    const { Component, destroyPlatform, inject, provideZonelessChangeDetection } = await import('@angular/core');
    const { bootstrapApplication } = await import('@angular/platform-browser');
    const { provideServerRendering, renderApplication } = await import('@angular/platform-server');
    const { CckToast, provideCckToast } = await import('../index');
    const seen: string[] = [];

    @Component({ selector: 'app-root', template: `<p>page</p>` })
    class Root {
      readonly page = 'page';

      constructor() {
        const ref = inject(CckToast).open('Saved', 'Undo');
        ref.afterDismissed().subscribe((value) => seen.push(`dismissed:${String(value.dismissedByAction)}`));
        ref.update({ message: 'x' });
        ref.dismiss();
      }
    }

    destroyPlatform();
    const flags = globalThis as { ngDevMode?: unknown };
    const devMode = flags.ngDevMode;
    flags.ngDevMode = false;
    let html: string;
    try {
      html = await renderApplication(
        (context) =>
          bootstrapApplication(
            Root,
            { providers: [provideZonelessChangeDetection(), provideServerRendering(), provideCckToast()] },
            context,
          ),
        { document: '<html><body><app-root></app-root></body></html>' },
      );
    } finally {
      flags.ngDevMode = devMode;
      destroyPlatform();
    }
    expect(html).toContain('page');
    expect(html).not.toContain('cck-toast');
    expect(html).not.toContain('aria-live');
    expect(seen).toEqual(['dismissed:false']);
  }, 120_000);
});
