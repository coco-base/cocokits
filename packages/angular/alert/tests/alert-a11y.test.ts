import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CckButtonImports } from '../../button';
import { CckSvgIconImports } from '../../svg-icon';
import { CckAlertImports } from '../index';

const imports = [...CckAlertImports, ...CckSvgIconImports, ...CckButtonImports];
const withIcon = `<cck-alert><cck-alert-icon><cck-svg-icon iconName="info" /></cck-alert-icon>
  <cck-alert-content><div cckAlertTitle>Error</div><cck-alert-description>Try again</cck-alert-description></cck-alert-content></cck-alert>`;

describe('Alert accessibility', () => {
  it('has the alert role by default and its accessible text is the text only', async () => {
    await render(withIcon, { imports });
    expect(screen.getByRole('alert').textContent.replace(/\s+/g, '')).toBe('ErrorTryagain');
  });

  it('has the status role when asked', async () => {
    await render(`<cck-alert role="status">Saved</cck-alert>`, { imports });
    expect(screen.getByRole('status').textContent).toBe('Saved');
  });

  it.each([
    ['default', withIcon],
    ['status', `<cck-alert role="status">Saved</cck-alert>`],
    ['none', `<cck-alert role="none"><cck-alert-description>Note</cck-alert-description></cck-alert>`],
    ['heading title', `<cck-alert><cck-alert-content><h3 cckAlertTitle>Failed</h3></cck-alert-content></cck-alert>`],
    ['empty', `<cck-alert></cck-alert>`],
  ])('has no axe violations: %s', async (_name, template) => {
    const { container } = await render(template, { imports });
    expect((await axe(container)).violations).toEqual([]);
  });

  it('is not tabbable and leaves the Tab order unchanged', async () => {
    await render(
      `<button cckButton id="a">Before</button><cck-alert>Text</cck-alert><button cckButton id="b">After</button>`,
      { imports },
    );
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement?.id).toBe('a');
    await user.tab();
    expect(document.activeElement?.id).toBe('b');
  });
});
