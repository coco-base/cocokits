import { render } from '@testing-library/angular';
import { isInaccessible } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { skeletonAnatomy, skeletonMeta } from '@cocokits/machines/skeleton';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { CckSkeleton, CckSkeletonImports } from '../index';

const imports = [...CckSkeletonImports];

function must<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('expected a value');
  return value;
}

describe('CckSkeleton', () => {
  it('renders one empty cck-skeleton with the class and aria-hidden', async () => {
    const { container } = await render(`<cck-skeleton />`, { imports });
    const all = container.querySelectorAll('cck-skeleton');
    expect(all).toHaveLength(1);
    const el = must(all[0]);
    expect(el.className).toBe(skeletonAnatomy.classes.root);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.childNodes).toHaveLength(0);
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('tabindex')).toBe(false);
    expect(el.getAttributeNames().filter((n) => n.startsWith('data-'))).toEqual([]);
    expect(skeletonMeta.dataAttrs.root).toEqual([]);
  });

  it('exports the directive under the exportAs name', async () => {
    const { fixture } = await render(`<cck-skeleton #s="cckSkeleton" />`, { imports });
    expect(fixture.debugElement.children[0]?.injector.get(CckSkeleton)).toBeInstanceOf(CckSkeleton);
  });

  it('lets native attributes reach the element and adds the class', async () => {
    const { container } = await render(
      `<cck-skeleton id="line" class="mine" style="width: 10px" hidden data-testid="s" />`,
      { imports },
    );
    const el = must(container.querySelector<HTMLElement>('cck-skeleton'));
    expect(el.id).toBe('line');
    expect(el.hidden).toBe(true);
    expect(el.getAttribute('data-testid')).toBe('s');
    expect(el.style.width).toBe('10px');
    expect(el.classList.contains('mine')).toBe(true);
    expect(el.classList.contains(skeletonAnatomy.classes.root)).toBe(true);
  });

  it('replaces an aria-hidden the author writes', async () => {
    const { container } = await render(`<cck-skeleton aria-hidden="false" />`, { imports });
    expect(container.querySelector('cck-skeleton')?.getAttribute('aria-hidden')).toBe('true');
  });

  describe('accessibility', () => {
    it('is not in the accessibility tree', async () => {
      const { container } = await render(`<cck-skeleton />`, { imports });
      const el = must(container.querySelector<HTMLElement>('.cck-skeleton'));
      expect(el.getAttribute('aria-hidden')).toBe('true');
      expect(el.hasAttribute('role')).toBe(false);
      expect(el.hasAttribute('tabindex')).toBe(false);
      expect(isInaccessible(el)).toBe(true);
    });

    it.each([
      ['alone', `<cck-skeleton />`],
      ['in a busy region', `<section aria-busy="true" aria-label="Order"><cck-skeleton /></section>`],
    ])('has no axe violations: %s', async (_name, template) => {
      const { container } = await render(template, { imports });
      expect((await axe(container)).violations).toEqual([]);
    });

    it('is not focusable: Tab goes from the button before it to the button after it', async () => {
      await render(`<button id="a">A</button><cck-skeleton /><button id="b">B</button>`, { imports });
      const user = userEvent.setup();
      await user.tab();
      expect(document.activeElement?.id).toBe('a');
      await user.tab();
      expect(document.activeElement?.id).toBe('b');
    });
  });
});
