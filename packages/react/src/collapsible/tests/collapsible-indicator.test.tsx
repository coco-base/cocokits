// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { collapsibleMeta } from '@cocokits/machines/collapsible';
import { drawnIconsIn, withPartIcons } from '../../internal/tests/part-icon-fixtures';
import { Collapsible } from '../index';
import { Example } from './fixtures';

afterEach(cleanup);

const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Details' });
const indicatorOf = (): Element | null => trigger().querySelector('.cck-collapsible__indicator');

describe('Collapsible indicator', () => {
  it('is hidden from assistive technology and draws the default chevron without a theme', () => {
    render(<Example />);
    const indicator = indicatorOf();
    expect(indicator?.tagName).toBe(collapsibleMeta.defaultElements?.indicator?.toUpperCase());
    expect(indicator?.getAttribute('aria-hidden')).toBe('true');
    expect(drawnIconsIn(indicator)).toEqual(['chevron-down']);
  });

  it('follows the open state', async () => {
    render(<Example />);
    expect(indicatorOf()?.getAttribute('data-state')).toBe('closed');
    await userEvent.click(trigger());
    expect(indicatorOf()?.getAttribute('data-state')).toBe('open');
  });

  it('draws the icon the theme names, when it is registered', () => {
    render(withPartIcons(<Example />));
    expect(drawnIconsIn(indicatorOf())).toEqual(['chevron-down']);
  });

  it('shows its own content instead of an icon', () => {
    render(
      <Collapsible.Root>
        <Collapsible.Trigger>
          Details
          <Collapsible.Indicator>
            <b>+</b>
          </Collapsible.Indicator>
        </Collapsible.Trigger>
        <Collapsible.Content>x</Collapsible.Content>
      </Collapsible.Root>,
    );
    expect(indicatorOf()?.innerHTML).toBe('<b>+</b>');
    expect(drawnIconsIn(indicatorOf())).toEqual([]);
  });

  it('is absent when the author leaves it out', () => {
    render(<Example indicator={false} />);
    expect(indicatorOf()).toBeNull();
  });
});
