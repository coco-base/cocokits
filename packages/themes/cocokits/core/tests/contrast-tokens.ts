import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/** The token reading and color math of contrast.test.ts, kept apart so the test stays under the file size limit. */
export interface Token {
  name: string;
  valuesByMode: Record<string, string | number>;
}
export interface Collection {
  name: string;
  modes: string[];
  tokens: Token[];
}

const tokensDir: string = join(import.meta.dirname, '..', 'src', 'tokens');
/** Reads one token file of `src/tokens`, for example `readTokens('button.tokens.json')`. */
export const readTokens = (file: string): { collections: Collection[] } =>
  JSON.parse(readFileSync(join(tokensDir, file), 'utf8')) as { collections: Collection[] };

/** The base token file, and each of its tokens by `<collection>#<token>`. */
export const base: { collections: Collection[] } = readTokens('base.tokens.json');
const index: Map<string, Token> = new Map<string, Token>(
  base.collections.flatMap((c) => c.tokens.map((t) => [`${c.name}#${t.name}`, t] as const)),
);
/** The five brand modes of Theme / Brand; every pair runs for each of them in both color modes. */
export const BRANDS: readonly string[] = ['Neutral', 'Blue', 'Green', 'Yellow', 'Red'];
export const MODES: readonly string[] = ['Light', 'Dark'];
export const FAMILIES: readonly string[] = ['brand', 'neutral', 'info', 'success', 'warning', 'danger', 'contrast'];

/** Follows the alias chain of a token down to its hex value, in one color mode and one brand mode. */
export function resolve(key: string, mode: string, brand: string): string {
  const token = index.get(key);
  if (!token) throw new Error(`no token ${key}`);
  const value = String(token.valuesByMode[mode]);
  const alias = /^\{(.+)\}$/.exec(value)?.[1];
  if (!alias) return value;
  const collection = alias.split('#')[0] ?? '';
  const next = collection === 'Core / Color' ? 'Default' : collection === 'Theme / Brand' ? brand : mode;
  return resolve(alias, next, brand);
}

export function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

export const activeColor: Collection | undefined = base.collections.find((c) => c.name === 'Theme / Active Color');

/** `color-mix(in srgb, fill, ink amount%)`, the hover fill of a solid control, rounded to whole channels. */
export function mix(fill: string, ink: string, amount: number): string {
  const channel = (hex: string, i: number): number => parseInt(hex.slice(i, i + 2), 16);
  const mixed = [1, 3, 5].map((i) =>
    Math.round(channel(fill, i) * (1 - amount / 100) + channel(ink, i) * (amount / 100)),
  );
  return `#${mixed.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

const buttonStructure: Collection | undefined = readTokens('button.tokens.json').collections.find(
  (c) => c.name === 'Button / Structure',
);
export const buttonToken = (name: string): string =>
  String(buttonStructure?.tokens.find((t) => t.name === name)?.valuesByMode.Default);
/** The share of the ink a Button mixes into its fill in one state (`hover-mix`, `active-mix`), followed to its number. */
export function buttonMix(name: string): number {
  return Number(index.get(/^\{(.+)\}$/.exec(buttonToken(name))?.[1] ?? '')?.valuesByMode.Default);
}
