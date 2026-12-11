// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { must } from '../../internal/tests/choice-helpers';
import { LEVELS, setAt, withLevels } from '../../internal/tests/config-levels';
import { provideToggleGroupConfig, type ToggleGroupConfig } from '../index';
import { groupView, mountView } from './fixtures';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

/** Whether a second press clears the pressed Toggle. */
async function clears(): Promise<string> {
  const first = must(document.querySelector<HTMLElement>('.cck-toggle'));
  await userEvent.click(first);
  await userEvent.click(first);
  return String(first.getAttribute('aria-checked') === 'false');
}

const values = { app: true, provider: false, instance: true };
const expected = { default: 'true', 'app-wide': 'false', 'per-component': 'true', instance: 'false' };

describe('ToggleGroup config levels', () => {
  it.each(LEVELS)('reads disallowEmpty of the %s level', async (level) => {
    const set = setAt(level, values);
    mountView(
      withLevels<ToggleGroupConfig>({
        componentKey: 'toggleGroup',
        provide: provideToggleGroupConfig,
        app: set.app === undefined ? undefined : { disallowEmpty: set.app },
        provider: set.provider === undefined ? undefined : { disallowEmpty: set.provider },
        content: groupView({ group: set.instance === undefined ? {} : { disallowEmpty: set.instance } }),
      }),
    );
    expect(await clears()).toBe(expected[level]);
  });

  it('ignores a config for loop: it is an input only', () => {
    expect(Object.keys({ disallowEmpty: true } satisfies ToggleGroupConfig)).toEqual(['disallowEmpty']);
  });
});
