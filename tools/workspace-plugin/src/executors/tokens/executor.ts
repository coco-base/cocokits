import type { ExecutorContext } from '@nx/devkit';
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { insideRoot } from '../inside-root';
import { emitTokens, mergeTokenFiles } from './emit';
import { emitModes } from './modes';
import type { TokensExecutorSchema } from './schema';
import type { TokenFile } from './types';

function writeFile(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

const GLOB_CHARACTERS = /[*?[\]{}]/;

/**
 * The files `inputs` name, in order: a plain path stays as written; a glob pattern expands to its matches in name
 * order. A file named twice is read once, at its first place. A pattern with no match fails.
 */
function expandInputs(root: string, inputs: readonly string[]): string[] {
  const seen = new Set<string>();
  const files: string[] = [];
  for (const input of inputs) {
    let matches = [input];
    if (GLOB_CHARACTERS.test(input)) {
      matches = globSync(input, { cwd: root })
        .map((match) => match.replaceAll('\\', '/'))
        .sort();
      if (matches.length === 0) throw new Error(`input: "${input}" matches no file`);
    }
    for (const match of matches) {
      const path = insideRoot(root, match, 'input');
      if (seen.has(path)) continue;
      seen.add(path);
      files.push(path);
    }
  }
  return files;
}

/**
 * Writes `output` from the token JSON `input` (one path, one glob pattern or a list of them, merged; a pattern
 * expands in name order). With `modesOutput` it also writes the TypeScript mode lists and the modes index. Every
 * output is built and every path is checked before the first file is written. Any build error is printed and fails
 * the target.
 */
export default function tokensExecutor(
  options: TokensExecutorSchema,
  context: ExecutorContext,
): Promise<{ success: boolean }> {
  try {
    const inputs = Array.isArray(options.input) ? options.input : [options.input];
    const output = insideRoot(context.root, options.output, 'output');
    const paths = expandInputs(context.root, inputs);
    const files = paths.map((path) => JSON.parse(readFileSync(path, 'utf8')) as TokenFile);
    const merged = mergeTokenFiles(files, paths);
    const css = emitTokens(merged, options.format ?? 'css');
    const modesOutput = options.modesOutput && insideRoot(context.root, options.modesOutput, 'modesOutput');
    const modes = modesOutput ? emitModes(merged) : undefined;
    writeFile(output, css);
    if (modesOutput && modes !== undefined) writeFile(modesOutput, modes);
    return Promise.resolve({ success: true });
  } catch (error) {
    console.error(`tokens: ${error instanceof Error ? error.message : String(error)}`);
    return Promise.resolve({ success: false });
  }
}
