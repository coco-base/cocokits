import { describe, expect, it } from 'vitest';
import { alertAnatomy, alertMeta, getAlertProps, type AlertRole } from '../index';

const classes = {
  root: 'cck-alert',
  icon: 'cck-alert__icon',
  content: 'cck-alert__content',
  title: 'cck-alert__title',
  description: 'cck-alert__description',
  actions: 'cck-alert__actions',
};

describe('alertAnatomy', () => {
  it('has the six part classes', () => {
    expect(alertAnatomy.classes).toEqual(classes);
  });
});

describe('getAlertProps', () => {
  it.each<[AlertRole | undefined, string | undefined]>([
    [undefined, 'alert'],
    ['alert', 'alert'],
    ['status', 'status'],
    ['none', undefined],
  ])('role %s gives the root role %s', (role, expected) => {
    const { root } = getAlertProps(role === undefined ? undefined : { role });
    expect(root.class).toBe('cck-alert');
    if (expected === undefined) {
      expect('role' in root).toBe(false);
    } else {
      expect(root.role).toBe(expected);
    }
  });

  it('gives every other part its class, and the icon aria-hidden', () => {
    const parts = getAlertProps();
    expect(parts.icon).toEqual({ class: classes.icon, 'aria-hidden': 'true' });
    expect(parts.content).toEqual({ class: classes.content });
    expect(parts.title).toEqual({ class: classes.title });
    expect(parts.description).toEqual({ class: classes.description });
    expect(parts.actions).toEqual({ class: classes.actions });
  });

  it('is pure', () => {
    const props = { role: 'status' } as const;
    expect(getAlertProps(props)).toEqual(getAlertProps(props));
    expect(props).toEqual({ role: 'status' });
  });
});

describe('alertMeta', () => {
  it('declares no data attribute and no keyboard row', () => {
    expect(alertMeta.dataAttrs).toEqual({
      root: [],
      icon: [],
      content: [],
      title: [],
      description: [],
      actions: [],
    });
    expect(alertMeta.keyboard).toEqual([]);
  });

  it('names the APG alert pattern and the root role', () => {
    expect(alertMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/alert/');
    expect(alertMeta.roles).toEqual({
      root: 'alert',
      icon: null,
      content: null,
      title: null,
      description: null,
      actions: null,
    });
  });

  it('lists the default elements', () => {
    expect(alertMeta.defaultElements).toEqual({
      root: 'div',
      icon: 'span',
      content: 'div',
      title: 'div',
      description: 'div',
      actions: 'div',
    });
  });
});
