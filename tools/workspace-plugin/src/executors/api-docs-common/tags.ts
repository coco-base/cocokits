import { tagLikeLineProblems } from './jsdoc';
import type { ApiValueJson, TagEntry } from './types';

/** The trimmed text of every tag with this name, in source order. */
export const tagsOf = (tags: readonly TagEntry[], name: string): string[] =>
  tags.filter((tag) => tag.name === name).map((tag) => tag.comment.trim());

const LINK = /\{@link(?:code|plain)?\s+([^}]*)\}/g;

/**
 * The text with each inline link as plain text: `{@link X}` becomes the code span `` `X` ``, and `{@link X | text}` (or
 * the JSDoc form `{@link X text}`) becomes `text`. The JSON is read by tables that cannot follow a link, so it holds no
 * link tag.
 */
export function withoutLinks(text: string): string {
  return text.replace(LINK, (_match, inner: string) => {
    const [target = '', label = ''] = inner.includes('|') ? inner.split('|', 2) : inner.trim().split(/\s+(.*)/s, 2);
    return label.trim() === '' ? `\`${target.trim()}\`` : label.trim();
  });
}

/** The TSDoc text with its links as plain text and its line breaks folded into spaces, paragraph by paragraph. */
export function paragraphsOf(description: string): string[] {
  return withoutLinks(description)
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s+/g, ' ').trim())
    .filter((paragraph) => paragraph !== '');
}

/** The `@defaultValue` text without the backticks that wrap it. */
export const defaultOf = (tags: readonly TagEntry[]): string | undefined => {
  const [text] = tagsOf(tags, 'defaultValue');
  return text === undefined || text === '' ? undefined : text.replace(/^`([^`]*)`$/, '$1');
};

/** The text after the first paragraph of a part's TSDoc, with its `@remarks`: what the page shows under the description. */
export function partRemarksOf(description: string, tags: readonly TagEntry[]): string | undefined {
  const [, ...rest] = paragraphsOf(description);
  const text = [...rest, ...tagsOf(tags, 'remarks').map(withoutLinks)].filter((item) => item !== '');
  return text.length === 0 ? undefined : text.join('\n\n');
}

/** The optional `remarks` and `examples` fields of a part: the text after its first paragraph and its `@example` tags. */
export function partDocFields(
  description: string,
  tags: readonly TagEntry[],
): { remarks?: string; examples?: string[] } {
  const remarks = partRemarksOf(description, tags);
  const examples = tagsOf(tags, 'example');
  return {
    ...(remarks === undefined ? {} : { remarks }),
    ...(examples.length > 0 ? { examples } : {}),
  };
}

/** The `@cckGroup <name>` of a member, or undefined. */
export const groupOf = (tags: readonly TagEntry[]): string | undefined => {
  const [text] = tagsOf(tags, 'cckGroup');
  return text === undefined || text === '' ? undefined : text;
};

/**
 * The name a `@cckLet <name>` tag gives the `$implicit` of a template context: what a template writes after `let-`.
 * Undefined without the tag and for a text that is no name (the caller reports it).
 */
export function letNameOf(tags: readonly TagEntry[]): string | undefined {
  const [text] = tagsOf(tags, 'cckLet');
  return text !== undefined && /^[A-Za-z_$][\w$]*$/.test(text) ? text : undefined;
}

/** Whether the tags hold `@cckShared`: the member comes from a props type every part shares. */
export const isShared = (tags: readonly TagEntry[]): boolean => tags.some((tag) => tag.name === 'cckShared');

/**
 * The meaning of each literal a `@cckValue <literal> - <meaning>` tag names, in source order. The literal may be
 * written with or without its quotes; the JSON holds it without them. A tag without that shape adds a problem
 * naming `label`.
 */
export function valuesOf(tags: readonly TagEntry[], label: string, problems: string[]): ApiValueJson[] {
  return tagsOf(tags, 'cckValue').flatMap((text) => {
    const match = /^(\S+)\s+-\s+(\S[\s\S]*)$/.exec(text);
    if (match === null) {
      problems.push(`${label}: "@cckValue ${text}" needs the shape "@cckValue <literal> - <meaning>"`);
      return [];
    }
    const [, literal = '', meaning = ''] = match;
    return [
      {
        value: literal.replace(/^(['"])(.*)\1$/, '$2'),
        description: withoutLinks(meaning).replace(/\s+/g, ' ').trim(),
      },
    ];
  });
}

/**
 * The `@param` texts of a function member as remark lines, `` `name`: text `` each: the page has no parameter table,
 * so the text of each parameter goes under the member's description.
 */
export const paramRemarksOf = (tags: readonly TagEntry[], tag = 'param'): string[] =>
  tagsOf(tags, tag).flatMap((text) => {
    const match = /^(\S+)\s+(?:-\s+)?(\S[\s\S]*)$/.exec(text);
    return match === null
      ? []
      : [
          `\`${match[1] ?? ''}\`: ${withoutLinks(match[2] ?? '')
            .replace(/\s+/g, ' ')
            .trim()}`,
        ];
  });

/**
 * Whether the tags hold `@cckShortForm`: the member is read only when the root sits on an element of its own (the short
 * form), so a host that applies the root through `hostDirectives` does not expose it.
 */
export const isShortForm = (tags: readonly TagEntry[]): boolean => tags.some((tag) => tag.name === 'cckShortForm');

/**
 * The part a `@cckAround <part>` class tag names: the part must hold that part. Undefined without the tag, `''` for the
 * tag without a part or with more than one word (the caller reports it).
 */
export function aroundOf(tags: readonly TagEntry[]): string | undefined {
  const [text] = tagsOf(tags, 'cckAround');
  return text === undefined || /^\S+$/.test(text) ? text : '';
}

/** Whether the tags hold `@internal`. */
export const isInternal = (tags: readonly TagEntry[]): boolean => tags.some((tag) => tag.name === 'internal');

/**
 * The canonical id of a member: its `@cckSemantic` tag when it has one, else `<component>.<name>`
 * (api-extraction.md, semantic ids). A tag that starts with `*.` (`*.readOnly`) stands for the component being
 * extracted, so a member inherited by several components gets each component's own id.
 */
export function semanticIdOf(componentName: string, name: string, tags: readonly TagEntry[]): string {
  const [semantic] = tagsOf(tags, 'cckSemantic');
  if (semantic === undefined || semantic === '') return `${componentName}.${name}`;
  return semantic.startsWith('*.') ? `${componentName}${semantic.slice(1)}` : semantic;
}

/**
 * The reason of a `@cckDefaultDiffers <reason>` tag: the default of the member differs from the other frameworks by
 * design. `undefined` without the tag, `''` for the tag without a reason (the caller reports it).
 */
export const defaultDiffersOf = (tags: readonly TagEntry[]): string | undefined => {
  const [text] = tagsOf(tags, 'cckDefaultDiffers');
  return text === undefined ? undefined : text.replace(/\s+/g, ' ');
};

/**
 * Checks the reason of an item tagged `@cckSemantic none`, which exists in one framework by design. It needs a
 * `@cckParity <reason>` (the reason is read here and never written to the JSON). An empty `@cckParity` is a problem
 * on any item. Returns whether the item is tagged `none`.
 */
export function checkParity(label: string, tags: readonly TagEntry[], problems: string[]): boolean {
  const parity = tagsOf(tags, 'cckParity');
  if (parity.some((text) => text === ''))
    problems.push(`${label}: "@cckParity" needs a reason ("@cckParity <reason>")`);
  const none = tagsOf(tags, 'cckSemantic').includes('none');
  if (none && !parity.some((text) => text !== ''))
    problems.push(`${label} is "@cckSemantic none" and needs a "@cckParity" reason`);
  return none;
}

/**
 * `{ frameworkOnly: true }` for a part class or component tagged `@cckSemantic none`: the part exists in some frameworks
 * only by design (the Tooltip Provider). The tag needs a `@cckParity` reason ({@link checkParity}).
 */
export function frameworkOnlyOf(
  name: string,
  tags: readonly TagEntry[],
  problems: string[],
): { frameworkOnly: true } | Record<string, never> {
  const none = checkParity(`${name}: the part`, tags, problems);
  return none || isProvider(tags) ? { frameworkOnly: true } : {};
}

/** The anatomy part name of an export tagged `@cckProvider`: it renders no part of the anatomy. */
export const PROVIDER_PART = 'configProvider';

/**
 * Whether an exported component is tagged `@cckProvider`: a config provider that renders no element and no part of the
 * anatomy. It is documented as an export (part `configProvider`, framework only: the other frameworks give the same
 * config by a function), and it needs no `@cckPart`.
 */
export const isProvider = (tags: readonly TagEntry[]): boolean => tags.some((tag) => tag.name === 'cckProvider');

/**
 * Checks the TSDoc of a part and adds a problem for each missing piece: the `@cckPart` tag and the description.
 * Returns the anatomy part the tag names, or an empty string.
 */
export function checkPartDoc(name: string, tags: readonly TagEntry[], description: string, problems: string[]): string {
  problems.push(...tagLikeLineProblems(name, { description, tags }));
  const part = isProvider(tags) ? PROVIDER_PART : (tagsOf(tags, 'cckPart')[0] ?? '');
  if (part === '')
    problems.push(`${name}: the TSDoc needs "@cckPart <part>" (the anatomy part it renders), or "@cckProvider"`);
  if (paragraphsOf(description).length === 0) problems.push(`${name}: no TSDoc description`);
  return part;
}

/** The slot a `@cckSlot <name> [<selector>] - <description>` tag declares. */
export interface SlotTag {
  readonly name: string;
  /** The `ng-content select`; absent for the default slot. */
  readonly selector?: string;
  readonly description: string;
}

/**
 * Parses the text of one `@cckSlot` tag, or returns undefined when it does not have the shape above. The first
 * ` - ` ends the name and selector, so the description may contain ` - `. The default slot has no selector.
 */
export function parseSlotTag(text: string): SlotTag | undefined {
  const delimiter = /\s-\s/.exec(text.trim());
  if (delimiter === null) return undefined;
  const source = text.trim();
  const [name = '', ...selectorWords] = source.slice(0, delimiter.index).split(/\s+/);
  const selector = selectorWords.join(' ');
  const description = withoutLinks(source.slice(delimiter.index + delimiter[0].length))
    .replace(/\s+/g, ' ')
    .trim();
  if (name === '' || description === '' || (name === 'default' && selector !== '')) return undefined;
  return { name, ...(selector === '' ? {} : { selector }), description };
}

/** The anatomy parts a class names: the first is its own, the others are rendered inside it (`renders`). */
export function partsOf(tags: readonly TagEntry[]): string[] {
  return tagsOf(tags, 'cckPart').filter((part) => part !== '');
}

/** The word that starts the reference form of `@cckTemplate` ({@link templateInputOf}). */
const TEMPLATE_INPUT = /^input(?:\s|$)/;

/** The `ng-template` selector a `@cckTemplate <selector>` tag names, or undefined (also for the reference form). */
export function templateOf(tags: readonly TagEntry[]): string | undefined {
  const [selector] = tagsOf(tags, 'cckTemplate');
  return selector === undefined || selector === '' || TEMPLATE_INPUT.test(selector) ? undefined : selector;
}

/**
 * The `@cckTemplate input <part> <input>` tag: the part is declared inside a plain `ng-template` that is given by
 * reference to the input `<input>` of the part `<part>`. Undefined when the tag is absent or has the selector form; a
 * malformed one is `null`.
 */
export function templateInputOf(tags: readonly TagEntry[]): { partName: string; inputName: string } | null | undefined {
  const [text] = tagsOf(tags, 'cckTemplate');
  if (text === undefined || !TEMPLATE_INPUT.test(text)) return undefined;
  const [, part, input, ...rest] = text.split(/\s+/);
  return part && input && rest.length === 0 ? { partName: part, inputName: input } : null;
}

/** The `@cckSection <part> <slot> <input>` tag, or undefined when it is absent; a malformed one is `null`. */
export function sectionOf(
  tags: readonly TagEntry[],
): { partName: string; slotName: string; inputName: string } | null | undefined {
  const [text] = tagsOf(tags, 'cckSection');
  if (text === undefined) return undefined;
  const [part, slot, input, ...rest] = text.split(/\s+/);
  return part && slot && input && rest.length === 0 ? { partName: part, slotName: slot, inputName: input } : null;
}

/**
 * The selectors named by the `@cckTemplate` tags and by the `ng-template` selectors of the `@cckSlot` tags of a list of
 * classes. A class with one of those selectors is a portal or slot-template directive: it renders no anatomy part, so
 * it needs no `@cckPart` and is no part of the `ApiDoc`.
 */
export function portalSelectors(classes: readonly { readonly jsdocTags: readonly TagEntry[] }[]): Set<string> {
  return new Set(
    classes.flatMap((entry) => [
      ...[templateOf(entry.jsdocTags)].filter((selector) => selector !== undefined),
      ...tagsOf(entry.jsdocTags, 'cckSlot').flatMap((text) => {
        const selector = parseSlotTag(text)?.selector;
        return selector?.startsWith('ng-template') === true ? [selector] : [];
      }),
    ]),
  );
}
