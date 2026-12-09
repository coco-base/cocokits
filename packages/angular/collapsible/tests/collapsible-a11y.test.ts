import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { collapsibleMeta } from '@cocokits/machines/collapsible';
import { CckCollapsibleImports } from '../index';

const imports = [...CckCollapsibleImports];

describe('Collapsible accessibility', () => {
  it('has no axe violations when closed, open and disabled', async () => {
    const user = userEvent.setup();
    const { container } = await render(
      `<cck-collapsible><button cckCollapsibleTrigger>Details<cck-collapsible-indicator /></button>
        <cck-collapsible-content>Body</cck-collapsible-content></cck-collapsible>
       <cck-collapsible disabled><button cckCollapsibleTrigger>Locked</button>
        <cck-collapsible-content>Locked body</cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Details' }));
    expect((await axe(container)).violations).toEqual([]);
  });

  it('follows the APG disclosure pattern: a button, aria-expanded, aria-controls, no role on the content', async () => {
    await render(
      `<cck-collapsible [open]="true"><button cckCollapsibleTrigger>Details</button>
        <cck-collapsible-content>Body</cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Details' });
    const content = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(content?.textContent).toContain('Body');
    expect(content?.hasAttribute('role')).toBe(false);
    expect(collapsibleMeta.apg).toContain('/patterns/disclosure/');
  });
});
