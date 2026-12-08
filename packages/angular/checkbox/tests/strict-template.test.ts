import { describe, expect, it } from 'vitest';
import { COMPILE_TIMEOUT, compileStrictTemplate } from '../../tests/strict-template';

/**
 * A template compiled with `strictTemplates` rejects `value` on a `[formField]` control with a `checked` model
 * and accepts `submitValue`. This test detects Angular releases that change that contract.
 */
function compile(name: string, element: string, selector: string, cls: string): { ok: boolean; output: string } {
  return compileStrictTemplate(
    name,
    `import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { ${cls} } from '@cocokits/angular/${selector}';

@Component({
  selector: 'spike-host',
  imports: [FormField, ${cls}],
  template: \`${element}\`,
})
export class SpikeHost {
  readonly f = form(signal({ terms: false }));
}
`,
  );
}

describe('strict template checking of a [formField] choice control', { timeout: COMPILE_TIMEOUT }, () => {
  it.each([
    ['cck-checkbox', 'checkbox', 'CckCheckbox'],
    ['cck-switch', 'switch', 'CckSwitch'],
  ])('compiles %s with [formField] and submitValue', (selector, entry, cls) => {
    const result = compile(
      `ok-${entry}`,
      `<${selector} [formField]="f.terms" submitValue="yes">Accept</${selector}>`,
      entry,
      cls,
    );
    expect(result.output).toBe('');
    expect(result.ok).toBe(true);
  });

  it.each([
    ['cck-checkbox', 'checkbox', 'CckCheckbox'],
    ['cck-switch', 'switch', 'CckSwitch'],
  ])('rejects a value on %s with [formField]', (selector, entry, cls) => {
    const result = compile(
      `bad-${entry}`,
      `<${selector} [formField]="f.terms" value="yes">Accept</${selector}>`,
      entry,
      cls,
    );
    expect(result.ok).toBe(false);
    expect(result.output).toMatch(/NG8022/);
  });
});
