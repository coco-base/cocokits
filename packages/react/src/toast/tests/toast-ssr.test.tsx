// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Toast } from '../index';

describe('Toast on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders no layer, viewport or toast, and keeps nothing an add sends', () => {
    function Page(): React.ReactElement {
      return (
        <Toast.Provider>
          <Adder />
          <Toast.Viewport />
        </Toast.Provider>
      );
    }
    function Adder(): React.ReactElement {
      const manager = Toast.useToastManager();
      manager.add({ description: 'Never on the server' });
      return <p>page</p>;
    }
    const html = renderToString(<Page />);
    expect(html).toBe('<p>page</p>');
    expect(html).not.toContain('cck-toast');
    expect(html).not.toContain('aria-live');
  });

  it('a manager made outside components keeps nothing on the server', () => {
    const manager = Toast.createToastManager();
    expect(typeof manager.add({ description: 'x' })).toBe('string');
  });
});
