import { createSSRApp } from 'vue';
import { describe, expect, it } from 'vitest';
import { createComponentConfig, provideConfig } from '@cocokits/vue-core';
import '../../breadcrumb';
import { provideDialogConfig } from '../../dialog';
import '../../chip';
import '../../chip-list';
import '../../popover';
import '../../select';
import { provideTabsConfig } from '../../tabs';
import '../../tooltip';

/** The compiler is the test: an unused `@ts-expect-error` fails `typecheck`. */
describe('the merged app-wide config type', () => {
  it('accepts the keys of the six components', () => {
    const app = createSSRApp({});
    provideConfig(
      {
        locale: 'de-DE',
        select: { typeaheadDebounceInterval: 300, canSelectNullableOptions: true },
        tabs: { activationMode: 'manual', unmountOnHide: false },
        dialog: { modal: false, closePredicate: () => true, width: '40rem' },
        popover: { side: 'top', align: 'start' },
        tooltip: { delayDuration: 300, side: 'bottom' },
        chip: { labels: { remove: 'Entfernen' } },
        chipList: { delimiter: /[,;]/, addOnPaste: true, max: 5 },
        breadcrumb: { labels: { root: 'Brotkrumen' } },
      },
      app,
    );
    expect(app).toBeDefined();
  });

  it('rejects a wrong key, a wrong value and a name that no declaration added', () => {
    // @ts-expect-error `tabz` is no key of the app-wide config.
    const wrongKey: Parameters<typeof provideConfig>[0] = { tabz: {} };
    // @ts-expect-error `activationMode` takes `'automatic'` or `'manual'`.
    const wrongValue: Parameters<typeof provideConfig>[0] = { tabs: { activationMode: 'sometimes' } };
    // @ts-expect-error no `declare module` added `tabz`.
    createComponentConfig('tabz', {});
    // @ts-expect-error the per-component provider takes the keys of its own config only.
    provideTabsConfig({ modal: true });
    // @ts-expect-error a number is no `disableClose`.
    provideDialogConfig({ disableClose: 1 });
    expect([wrongKey, wrongValue]).toHaveLength(2);
  });
});
