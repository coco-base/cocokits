/** The tokens of a native `accept` string: split at commas, trimmed, lower-cased, empty ones dropped. */
export function acceptTokens(accept: string | undefined): readonly string[] {
  return (accept ?? '')
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter((token) => token !== '');
}

/**
 * Whether one token matches a file. The any-type token (a star on both sides of the slash) matches every
 * file, also one without a type; `.ext` matches the end of the file name; `type/*` matches a MIME type that
 * starts with `type/`; any other token must equal the MIME type. Names and types compare without case.
 */
export function tokenMatches(token: string, name: string, type: string): boolean {
  const mime = type.toLowerCase();
  if (token === '*/*') return true;
  if (token.startsWith('.')) return name.toLowerCase().endsWith(token);
  if (token.endsWith('/*')) return mime.startsWith(token.slice(0, -1));
  return mime === token;
}

/** Whether no `accept` is set, or one token matches the file. */
export function acceptsFile(tokens: readonly string[], name: string, type: string): boolean {
  return tokens.length === 0 || tokens.some((token) => tokenMatches(token, name, type));
}
