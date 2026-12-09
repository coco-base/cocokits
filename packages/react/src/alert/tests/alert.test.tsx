// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { alertAnatomy } from '@cocokits/machines/alert';
import { Alert, AlertTitle } from '../index';
import { FullAlert } from './fixtures';

afterEach(cleanup);

const classes = alertAnatomy.classes;

function pick(scope: ParentNode, selector: string): Element {
  const element = scope.querySelector(selector);
  if (!element) throw new Error(`No element for ${selector}`);
  return element;
}

describe('Alert parts', () => {
  it('renders the six parts with their classes, the nesting and the author attributes', () => {
    const { container } = render(
      <Alert.Root id="root" className="mine" aria-label="note">
        <Alert.Icon id="icon">i</Alert.Icon>
        <Alert.Content id="content">
          <Alert.Title id="title">T</Alert.Title>
          <Alert.Description id="description">D</Alert.Description>
          <Alert.Actions id="actions">A</Alert.Actions>
        </Alert.Content>
      </Alert.Root>,
    );
    const root = pick(container, '#root');
    expect(root.tagName).toBe('DIV');
    expect(root.className).toBe(`${classes.root} mine`);
    expect(root.getAttribute('aria-label')).toBe('note');
    const expected: Record<string, [string, string]> = {
      icon: ['SPAN', classes.icon],
      content: ['DIV', classes.content],
      title: ['DIV', classes.title],
      description: ['DIV', classes.description],
      actions: ['DIV', classes.actions],
    };
    for (const [id, [tag, className]] of Object.entries(expected)) {
      const element = pick(container, `#${id}`);
      expect(element.tagName).toBe(tag);
      expect(element.className).toBe(className);
    }
    expect(pick(container, '#title').parentElement).toBe(container.querySelector('#content'));
    expect(pick(container, '#icon').parentElement).toBe(root);
  });

  it('adds no tabindex, style, aria-live or data attribute', () => {
    const { container } = render(<FullAlert />);
    for (const element of Array.from(container.querySelectorAll('*'))) {
      const names = element.getAttributeNames();
      expect(names).not.toContain('tabindex');
      expect(names).not.toContain('style');
      expect(names).not.toContain('aria-live');
      expect(names.filter((name) => name.startsWith('data-'))).toEqual([]);
    }
  });

  it('renders a part alone, without a root', () => {
    render(<AlertTitle data-testid="t">Alone</AlertTitle>);
    expect(screen.getByTestId('t').className).toBe(classes.title);
  });

  it('flat names and the namespace are the same parts', () => {
    expect(Alert.Title).toBe(AlertTitle);
  });
});

describe('Alert role', () => {
  it.each([
    [undefined, 'alert'],
    ['alert', 'alert'],
    ['status', 'status'],
    ['none', null],
  ] as const)('role %s renders %s', (role, expected) => {
    const { container } = render(<Alert.Root role={role} />);
    expect(container.firstElementChild?.getAttribute('role')).toBe(expected);
  });

  it('follows a change of role in place', () => {
    const { container, rerender } = render(<Alert.Root role="alert" />);
    const root = container.firstElementChild;
    rerender(<Alert.Root role="status" />);
    expect(container.firstElementChild).toBe(root);
    expect(root?.getAttribute('role')).toBe('status');
    rerender(<Alert.Root role="none" />);
    expect(root?.getAttribute('role')).toBeNull();
  });

  it('survives StrictMode', () => {
    const { container } = render(
      <StrictMode>
        <FullAlert role="status" />
      </StrictMode>,
    );
    expect(pick(container, '#root').getAttribute('role')).toBe('status');
  });
});

describe('Alert accessibility', () => {
  it('hides the icon and reads the text only', () => {
    render(<FullAlert />);
    expect(pick(document, '#icon').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('SavedYour changes are stored.UndoDismiss');
  });

  it('has no axe violation', async () => {
    const { container } = render(<FullAlert />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
