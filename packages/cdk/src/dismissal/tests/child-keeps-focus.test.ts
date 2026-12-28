// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { childKeepsFocus, type DismissReason } from '../index';
import { el, layerFor } from './helpers';

const FOCUS: DismissReason[] = ['escape', 'focus-out'];

describe('childKeepsFocus', () => {
  it('is true only while a child that closes on focus-out is open', () => {
    const { layer } = layerFor([el('outer')], { dismissOn: FOCUS });
    layerFor([el('other')], { dismissOn: FOCUS });
    expect(childKeepsFocus(layer)).toBe(false);
    const child = layerFor([el('child')], { dismissOn: FOCUS, getParent: () => layer }).layer;
    expect(childKeepsFocus(layer)).toBe(true);
    expect(childKeepsFocus(child)).toBe(false);
    child.exit();
    expect(childKeepsFocus(layer)).toBe(false);
  });

  it('looks past a child that stays open, such as a submenu', () => {
    const { layer } = layerFor([el('menu')], { dismissOn: FOCUS });
    const submenu = layerFor([el('submenu')], { getParent: () => layer }).layer;
    expect(childKeepsFocus(layer)).toBe(false);
    layerFor([el('popup')], { dismissOn: FOCUS, getParent: () => submenu });
    expect(childKeepsFocus(layer)).toBe(true);
  });

  it('is false without a layer', () => {
    expect(childKeepsFocus(null)).toBe(false);
  });
});
