import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Token {
  name: string;
  valuesByMode: Record<string, string | number>;
}
export interface Collection {
  name: string;
  modes: string[];
  tokens: Token[];
}

const tokensDir = join(import.meta.dirname, '..', 'src', 'tokens');

/** Reads one token file of `src/tokens`, for example `readTokens('button.tokens.json')`. */
export const readTokens = (file: string): { collections: Collection[] } =>
  JSON.parse(readFileSync(join(tokensDir, file), 'utf8')) as { collections: Collection[] };

/** The base token file, and each of its tokens by `<collection>#<token>`. */
export const base: { collections: Collection[] } = readTokens('base.tokens.json');
export const index: Map<string, Token> = new Map<string, Token>(
  base.collections.flatMap((c) => c.tokens.map((t) => [`${c.name}#${t.name}`, t] as const)),
);
