// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('message dialogs on the server', () => {
  // The first import compiles the Dialog and every control of the Prompt on a cold cache; under load that takes
  // more than the default.
  it('imports without a DOM, and a call renders nothing and answers as closed without an answer', async () => {
    expect(typeof window).toBe('undefined');
    const { Component, destroyPlatform, inject, provideZonelessChangeDetection } = await import('@angular/core');
    const { bootstrapApplication } = await import('@angular/platform-browser');
    const { provideServerRendering, renderApplication } = await import('@angular/platform-server');
    const { CckMessageDialog, CckMessageDialogImports } = await import('../index');
    const seen: string[] = [];

    @Component({
      selector: 'app-root',
      imports: [CckMessageDialogImports],
      template: `<p>{{ state }}</p>
        <ng-template
          cckConfirmDialog
          title="Delete?"
          description="Gone."
          [open]="true"
          (closed)="seen.push('template')"
        />`,
    })
    class Root {
      protected readonly seen = seen;
      protected readonly state: string;

      constructor() {
        const ref = inject(CckMessageDialog).confirm({ title: 'Delete?', description: 'Gone.' });
        ref.afterClosed().subscribe((value) => seen.push(`closed:${String(value)}`));
        this.state = ref.getState();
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
            { providers: [provideZonelessChangeDetection(), provideServerRendering()] },
            context,
          ),
        { document: '<html><head></head><body><app-root></app-root></body></html>' },
      );
    } finally {
      flags.ngDevMode = devMode;
    }
    expect(html).toContain('<p>closed</p>');
    expect(html).not.toContain('<dialog');
    expect(html).not.toContain('cck-message-dialog');
    expect(seen).toEqual(['closed:undefined']);
  }, 120_000);
});
