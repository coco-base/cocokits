// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { fullAlert, mountView, pick } from './fixtures';

afterEach(cleanup);

describe('Alert accessibility', () => {
  it.each(['alert', 'status', 'none'] as const)('has no axe violations with role %s', async (role) => {
    const { container } = mountView(() => fullAlert(role));
    expect((await axe(container)).violations).toEqual([]);
  });

  it('is never focusable', () => {
    const { container } = mountView(() => fullAlert());
    expect(pick(container, '#root').tabIndex).toBe(-1);
    expect(pick(container, '#root').hasAttribute('tabindex')).toBe(false);
  });
});
