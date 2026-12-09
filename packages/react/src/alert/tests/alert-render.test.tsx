// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { createRef, type ComponentType } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { alertAnatomy } from '@cocokits/machines/alert';
import { Alert } from '../index';

afterEach(cleanup);

const parts = [
  ['root', Alert.Root],
  ['icon', Alert.Icon],
  ['content', Alert.Content],
  ['title', Alert.Title],
  ['description', Alert.Description],
  ['actions', Alert.Actions],
] as const;

describe('Alert render prop', () => {
  it.each(parts)('%s: element form keeps class, ref and children', (name, Part) => {
    const View = Part as ComponentType<Record<string, unknown>>;
    const ref = createRef<HTMLElement>();
    const own = createRef<HTMLHeadingElement>();
    render(
      <View data-testid="p" ref={ref} render={<h3 ref={own} className="mine" />}>
        text
      </View>,
    );
    const element = screen.getByTestId('p');
    expect(element.tagName).toBe('H3');
    expect(element.className).toBe(`${alertAnatomy.classes[name]} mine`);
    expect(element.textContent).toBe('text');
    expect(ref.current).toBe(element);
    expect(own.current).toBe(element);
  });

  it.each(parts)('%s: function form gets all props and an empty state', (name, Part) => {
    const View = Part as ComponentType<Record<string, unknown>>;
    const ref = createRef<HTMLElement>();
    let seen: unknown;
    render(
      <View
        data-testid="p"
        ref={ref}
        render={(props: Record<string, unknown>, state: unknown) => {
          seen = state;
          return <section {...props} />;
        }}
      >
        text
      </View>,
    );
    const element = screen.getByTestId('p');
    expect(element.tagName).toBe('SECTION');
    expect(element.className).toBe(alertAnatomy.classes[name]);
    expect(element.textContent).toBe('text');
    expect(ref.current).toBe(element);
    expect(seen).toEqual({});
  });

  it('keeps the role of the root and aria-hidden of the icon on another element', () => {
    render(
      <Alert.Root role="status" data-testid="r" render={<section />}>
        <Alert.Icon data-testid="i" render={<i />} />
      </Alert.Root>,
    );
    expect(screen.getByTestId('r').getAttribute('role')).toBe('status');
    expect(screen.getByTestId('i').getAttribute('aria-hidden')).toBe('true');
  });
});
