import { memberOf, withoutUndefined } from '../api-docs-common/member';
import { readType } from '../api-docs-common/read-type';
import {
  aroundOf,
  checkPartDoc,
  frameworkOnlyOf,
  isShortForm,
  paragraphsOf,
  partDocFields,
  parseSlotTag,
  partsOf,
  sectionOf,
  tagsOf,
  templateInputOf,
  templateOf,
} from '../api-docs-common/tags';
import type { ApiMemberJson, ApiPartJson, ApiSlotJson, ApiValueJson, TagEntry } from '../api-docs-common/types';
import type { MemberInfo } from './members';

/** The fields of a member entry of `getApiDocumentation` that the conversion reads. */
export interface DocMember {
  readonly name: string;
  readonly type?: string;
  readonly description: string;
  readonly jsdocTags: readonly TagEntry[];
  readonly signatures?: readonly {
    readonly params: readonly { readonly name: string; readonly type: string; readonly isOptional: boolean }[];
    readonly returnType: string;
  }[];
}

/** The fields of a directive or component entry of `getApiDocumentation` that the conversion reads. */
export interface DocDirective {
  readonly name: string;
  readonly selector: string;
  readonly description: string;
  readonly jsdocTags: readonly TagEntry[];
  readonly members: readonly DocMember[];
}

/** A type text with its aliases of string literals expanded, and the `@cckValue` meanings of those aliases. */
export interface ExpandedType {
  readonly text: string;
  readonly values: readonly ApiValueJson[];
}

const asWritten = (type: string): ExpandedType => ({ text: type, values: [] });

function typeOf(info: MemberInfo, doc: DocMember, expand: (type: string) => ExpandedType): ExpandedType {
  const [signature] = doc.signatures ?? [];
  if (info.kind === 'method' && signature) {
    const params = signature.params.map((param) => `${param.name}${param.isOptional ? '?' : ''}: ${param.type}`);
    return asWritten(`(${params.join(', ')}) => ${signature.returnType}`);
  }
  return expand(readType(doc.type ?? 'unknown'));
}

/** `ApiMember` of one member, or undefined when the member has no TSDoc (the caller reports it). */
function angularMemberOf(
  componentName: string,
  info: MemberInfo,
  doc: DocMember,
  expand: (type: string) => ExpandedType,
  owner: string,
  problems: string[],
): ApiMemberJson | undefined {
  const type = typeOf(info, doc, expand);
  const member = memberOf(
    componentName,
    {
      name: info.publicName,
      type: type.text,
      aliasValues: type.values,
      required: info.required,
      description: doc.description,
      tags: doc.jsdocTags,
    },
    owner,
    problems,
  );
  return member && isShortForm(doc.jsdocTags) ? { ...member, shortForm: true } : member;
}

/** The slots of a class, from its `@cckSlot` tags. A malformed tag is added to `problems`. */
function slotsOf(componentName: string, entry: DocDirective, problems: string[]): ApiSlotJson[] {
  const slots: ApiSlotJson[] = [];
  for (const text of tagsOf(entry.jsdocTags, 'cckSlot')) {
    const slot = parseSlotTag(text);
    if (slot === undefined) {
      problems.push(
        `${entry.name}: "@cckSlot ${text}" needs the shape "@cckSlot <name> [<selector>] - <description>", and the default slot has no selector`,
      );
      continue;
    }
    slots.push({
      name: slot.name,
      semanticId: `${componentName}.${slot.name}`,
      type: 'content',
      required: false,
      description: slot.description,
      ...(slot.selector === undefined ? {} : { selector: slot.selector }),
    });
  }
  return slots;
}

/** The ApiMember list a kind goes to. A model is a prop (its output side is `bindings`). */
export function listOf(kind: MemberInfo['kind']): 'props' | 'events' | 'methods' {
  if (kind === 'input' || kind === 'model') return 'props';
  return kind === 'output' ? 'events' : 'methods';
}

/** The anatomy part of a directive: the part of the base part a theme directive owns, else its `@cckPart`. */
function anatomyPartOf(entry: DocDirective, ownerPart: string | undefined, problems: string[]): string {
  return ownerPart ?? checkPartDoc(entry.name, entry.jsdocTags, entry.description, problems);
}

/** The `templateSelector` or `templateInput` a `@cckTemplate` tag gives a part. A malformed tag is added to `problems`. */
function templateFieldsOf(
  entry: DocDirective,
  problems: string[],
): Pick<ApiPartJson, 'templateSelector' | 'templateInput'> {
  const selector = templateOf(entry.jsdocTags);
  if (selector !== undefined) return { templateSelector: selector };
  const input = templateInputOf(entry.jsdocTags);
  if (input === null) {
    problems.push(`${entry.name}: "@cckTemplate input" needs the shape "@cckTemplate input <part> <input>"`);
  }
  return input ? { templateInput: input } : {};
}

/** The `around` field a `@cckAround <part>` tag gives a part. A tag without one part is added to `problems`. */
function aroundFieldOf(entry: DocDirective, problems: string[]): Pick<ApiPartJson, 'around'> {
  const around = aroundOf(entry.jsdocTags);
  if (around === '') problems.push(`${entry.name}: "@cckAround" needs the shape "@cckAround <part>"`);
  return around ? { around } : {};
}

/**
 * `ApiPart` of a public directive or component. `members` are the public members of the class and of every class it
 * extends; `ownerPart` is the anatomy part of the base part a theme directive owns. Every problem is added to `problems` (a missing `@cckPart`, a missing TSDoc), so one run reports all.
 */
export function partOf(
  componentName: string,
  entry: DocDirective,
  members: readonly MemberInfo[],
  problems: string[],
  expand: (type: string) => ExpandedType = asWritten,
  ownerPart?: string,
): ApiPartJson {
  // A theme directive stands for the base part its selector names, not the one of its `@cckPart` (a selector list).
  const part = anatomyPartOf(entry, ownerPart, problems);
  const [, ...renders] = partsOf(entry.jsdocTags);
  const noElement = tagsOf(entry.jsdocTags, 'cckNoElement').length > 0;
  const section = sectionOf(entry.jsdocTags);
  if (section === null) {
    problems.push(`${entry.name}: "@cckSection" needs the shape "@cckSection <part> <slot> <input>"`);
  }
  // The members of a part other than the root carry the part in their semantic id (`tabs.trigger.disabled`).
  const idScope = part === 'root' || part === '' ? componentName : `${componentName}.${part}`;
  const result: ApiPartJson = {
    name: entry.name,
    semanticId: `${componentName}.${part}`,
    selector: entry.selector,
    ...(noElement ? {} : { anatomyPart: part }),
    ...(renders.length > 0 ? { renders } : {}),
    ...(section ? { section } : {}),
    ...templateFieldsOf(entry, problems),
    ...aroundFieldOf(entry, problems),
    ...frameworkOnlyOf(entry.name, entry.jsdocTags, problems),
    description: paragraphsOf(entry.description)[0] ?? '',
    ...partDocFields(entry.description, entry.jsdocTags),
    props: [],
    events: [],
    slots: slotsOf(componentName, entry, problems),
    methods: [],
  };
  const bindings: NonNullable<ApiPartJson['bindings']> = [];
  for (const info of members) {
    const doc = entry.members.find((candidate) => candidate.name === info.name);
    const member = doc ? angularMemberOf(idScope, info, doc, expand, entry.name, problems) : undefined;
    if (member === undefined) {
      problems.push(`${entry.name}.${info.publicName}: no TSDoc description (declared in ${info.declaredIn})`);
      continue;
    }
    result[listOf(info.kind)].push(member);
    if (info.kind === 'model') {
      bindings.push({ semanticId: member.semanticId, value: member.name, syntax: `[(${member.name})]` });
    }
  }
  if (bindings.length > 0) result.bindings = bindings;
  return result;
}

/**
 * A problem for each output `<x>Change` of a part that also has the input or model `x`: a template reads the two as the
 * pair `[(x)]`, so a reason output needs another name. The output of a model is no event, so a model has no problem.
 * An output that sends the type of its input is the pair itself, written by hand where a `model()` reports too little
 * (`opened` and `openedChange` of the Date picker), and has none either.
 */
export function outputNameProblems(part: ApiPartJson): string[] {
  const valueType = (type: string): string => withoutUndefined(type, false);
  return part.events.flatMap(({ name, type }) => {
    const input = part.props.find((prop) => `${prop.name}Change` === name);
    return input === undefined || valueType(input.type) === valueType(type)
      ? []
      : [
          `${part.name}: output "${name}" pairs with the input "${input.name}"; a reason output is named for the value that changed, never after an input or model (signals-and-inputs.md)`,
        ];
  });
}
