import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import executor from './executor';
import type { TokenFile } from './types';

const tokenFile = (collectionName: string, tokenName: string): TokenFile => ({
  $meta: { globalPrefix: 'cck' },
  collections: [
    {
      name: collectionName,
      tier: 1,
      defaultMode: 'Default',
      modes: ['Default'],
      tokens: [{ name: tokenName, type: 'number', unit: 'px', valuesByMode: { Default: 1 } }],
    },
  ],
});

describe('tokens executor, glob input', () => {
  let parent = '';
  let root = '';

  const write = (path: string, content: TokenFile): void => {
    writeFileSync(path, JSON.stringify(content));
  };
  const run = async (input: string | string[]): Promise<{ success: boolean; css: string }> => {
    const result = await executor({ input, output: 'out.css' }, { root } as never);
    return { success: result.success, css: result.success ? readFileSync(join(root, 'out.css'), 'utf8') : '' };
  };
  const order = (css: string): string[] => [...css.matchAll(/--cck-(first|a|b|c)-x/g)].map((match) => match[1] ?? '');

  beforeEach(() => {
    parent = mkdtempSync(join(tmpdir(), 'tokens-glob-'));
    root = join(parent, 'workspace');
    mkdirSync(join(root, 'tokens'), { recursive: true });
    write(join(root, 'tokens', 'base.tokens.json'), tokenFile('Core / First', 'first-x'));
    write(join(root, 'tokens', 'c.tokens.json'), tokenFile('Core / C', 'c-x'));
    write(join(root, 'tokens', 'a.tokens.json'), tokenFile('Core / A', 'a-x'));
    write(join(root, 'tokens', 'b.tokens.json'), tokenFile('Core / B', 'b-x'));
    writeFileSync(join(root, 'tokens', 'notes.json'), '{}');
    write(join(parent, 'outside.tokens.json'), tokenFile('Core / Outside', 'c-x'));
  });

  afterEach(() => {
    rmSync(parent, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('expands a pattern in name order, after the plain path before it', async () => {
    const { success, css } = await run(['tokens/base.tokens.json', 'tokens/*.tokens.json']);
    expect(success).toBe(true);
    expect(order(css)).toEqual(['first', 'a', 'b', 'c']);
  });

  it('reads a file matched twice once, at its first place', async () => {
    const { success, css } = await run(['tokens/c.tokens.json', 'tokens/*.tokens.json', 'tokens/a.tokens.json']);
    expect(success).toBe(true);
    expect(order(css)).toEqual(['c', 'a', 'b', 'first']);
  });

  it('gives the same declarations as the plain list, in another order', async () => {
    const list = await run([
      'tokens/base.tokens.json',
      'tokens/c.tokens.json',
      'tokens/a.tokens.json',
      'tokens/b.tokens.json',
    ]);
    const glob = await run(['tokens/base.tokens.json', 'tokens/*.tokens.json']);
    const lines = (css: string): string[] => css.split('\n').sort();
    expect(lines(glob.css)).toEqual(lines(list.css));
    expect(order(glob.css)).not.toEqual(order(list.css));
  });

  it('fails when a pattern matches no file', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { success } = await run('tokens/*.missing.json');
    expect(success).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('matches no file'));
  });

  it('fails when a pattern matches a file outside the workspace', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { success } = await run('../*.tokens.json');
    expect(success).toBe(false);
    expect(error).toHaveBeenCalledWith(expect.stringContaining('outside the workspace'));
  });
});
