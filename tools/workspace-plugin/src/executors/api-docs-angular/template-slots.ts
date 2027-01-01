import ts from 'typescript';
import { docOfNode, docOfSymbol, tagLikeLineProblems } from '../api-docs-common/jsdoc';
import {
  fieldsOfMembers,
  memberTypeTextOf,
  objectMembersOf,
  scopeFieldOf,
  slotFactsOf,
  type SlotFacts,
} from '../api-docs-common/scope';
import { defaultOf, letNameOf, paragraphsOf, partRemarksOf, tagsOf } from '../api-docs-common/tags';
import { typeParamsOf } from '../api-docs-common/type-params';
import type { ApiPartJson, ApiSlotJson } from '../api-docs-common/types';
import type { DocDirective } from './convert';
import { publicMembersOf } from './members';

/** What a template directive says about itself: what shows without it, when it is used and an example. */
function templateDetailOf(directive: DocDirective): { default?: string; remarks?: string; examples?: string[] } {
  const fallback = defaultOf(directive.jsdocTags);
  const remarks = partRemarksOf(directive.description, directive.jsdocTags);
  const examples = tagsOf(directive.jsdocTags, 'example');
  return {
    ...(fallback === undefined ? {} : { default: fallback }),
    ...(remarks === undefined ? {} : { remarks }),
    ...(examples.length > 0 ? { examples } : {}),
  };
}

/** The `static ngTemplateContextGuard` of a directive class, with the type after `ctx is`. */
function contextGuardOf(cls: ts.ClassDeclaration): { method: ts.MethodDeclaration; context: ts.TypeNode } | undefined {
  const method = cls.members.find(
    (member): member is ts.MethodDeclaration =>
      ts.isMethodDeclaration(member) && member.name.getText() === 'ngTemplateContextGuard',
  );
  const type = method?.type;
  return method !== undefined && type !== undefined && ts.isTypePredicateNode(type) && type.type !== undefined
    ? { method, context: type.type }
    : undefined;
}

/**
 * The scope that the context guard of a template directive declares. A `$implicit` member is the whole argument; its
 * name is its `@cckLet` tag, because the types of a template carry no name. Alone, an object is written as its fields
 * with its type and any other value as one field. Beside named members, those members are the fields.
 */
function contextFactsOf(program: ts.Program, cls: ts.ClassDeclaration, owner: string, problems: string[]): SlotFacts {
  const guard = contextGuardOf(cls);
  if (guard === undefined) return {};
  const checker = program.getTypeChecker();
  const at = guard.context;
  const members = checker.getTypeFromTypeNode(at).getProperties();
  const named = members.filter((member) => member.name !== '$implicit');
  const implicit = members.find((member) => member.name === '$implicit');
  const declared = [
    ...typeParamsOf(cls, docOfNode(cls), cls.name?.text ?? owner),
    ...typeParamsOf(guard.method, docOfNode(guard.method), 'ngTemplateContextGuard'),
  ];
  const fields = fieldsOfMembers(checker, named, at, owner, problems);
  if (implicit === undefined) return slotFactsOf({ scope: fields }, declared);
  const doc = docOfSymbol(checker, implicit);
  const letName = letNameOf(doc.tags);
  if (letName === undefined) {
    problems.push(`${owner}: the "$implicit" of the context needs a "@cckLet <name>" tag with the name you read it by`);
    return {};
  }
  if (named.length > 0) return slotFactsOf({ scope: fields, letName }, declared);
  const type = memberTypeTextOf(checker, implicit, at);
  const own = objectMembersOf(program, checker.getTypeOfSymbol(implicit));
  return slotFactsOf(
    own.length > 0
      ? { scope: fieldsOfMembers(checker, own, at, owner, problems), letName, letType: type }
      : { scope: [scopeFieldOf(letName, type, doc, owner, problems)], letName },
    declared,
  );
}

/** The classes that the value of an input can be, without `''`, `undefined` and the other members of its type. */
function classesOf(checker: ts.TypeChecker, cls: ts.ClassDeclaration, member: string): ts.Symbol[] {
  const symbol = cls.name === undefined ? undefined : checker.getSymbolAtLocation(cls.name);
  const property = symbol && checker.getPropertyOfType(checker.getDeclaredTypeOfSymbol(symbol), member);
  if (property === undefined) return [];
  const type = checker.getTypeOfSymbolAtLocation(property, cls);
  // A signal input is a function that returns the value.
  const value = type.getCallSignatures()[0]?.getReturnType() ?? type;
  return (value.isUnion() ? value.types : [value]).flatMap((item) => {
    const target = item.getSymbol();
    return target !== undefined && target.flags & ts.SymbolFlags.Class ? [target] : [];
  });
}

/** The parts of an entry point and its classes, by name. */
export interface EntryParts {
  readonly component: string;
  readonly parts: readonly ApiPartJson[];
  readonly classOf: (name: string) => ts.ClassDeclaration | undefined;
}

/**
 * The part a template takes through the input named as its own attribute (`ng-template[cckOption]` with the input
 * `cckOption`): the part gives the template its type. An input that takes no class gives none, and one that takes a
 * class that is no part of the entry point is a problem.
 */
function referenceOf(
  checker: ts.TypeChecker,
  directive: DocDirective,
  cls: ts.ClassDeclaration,
  entry: EntryParts,
  owner: string,
  problems: string[],
): ApiSlotJson['reference'] {
  const attributes = [...directive.selector.matchAll(/\[([\w-]+)\]/g)].map((match) => match[1]);
  const input = publicMembersOf(checker, cls).find(
    (member) => (member.kind === 'input' || member.kind === 'model') && attributes.includes(member.publicName),
  );
  if (input === undefined) return undefined;
  const classes = classesOf(checker, cls, input.name);
  const [first] = classes;
  if (first === undefined) return undefined;
  const part = entry.parts.find((candidate) =>
    classes.some((item) => item.valueDeclaration === entry.classOf(candidate.name)),
  );
  const label = `${owner}: the input "${input.publicName}"`;
  if (part === undefined) {
    problems.push(`${label} takes the class "${first.name}", which is no part of "${entry.component}"`);
    return undefined;
  }
  const text = directive.members.find((member) => member.name === input.name)?.description ?? '';
  const description = paragraphsOf(text)[0] ?? '';
  if (description === '') problems.push(`${label} has no TSDoc description`);
  return { input: input.publicName, part: part.semanticId, description };
}

/**
 * Gives each slot of a part whose selector is an `ng-template` what its directive says: its texts, the scope its
 * `ngTemplateContextGuard` declares and the part it takes as a reference. The parts are changed in place, after all of
 * them are read, because a template can name a part that is declared later.
 */
export function readTemplateSlots(
  program: ts.Program,
  entry: EntryParts,
  classes: readonly DocDirective[],
  problems: string[],
): void {
  for (const part of entry.parts) {
    part.slots = part.slots.map((slot) => {
      if (slot.selector?.startsWith('ng-template') !== true) return slot;
      const directive = classes.find((candidate) => candidate.selector.trim() === slot.selector);
      if (directive === undefined) return slot;
      const owner = `${part.name}.${slot.name}`;
      problems.push(...tagLikeLineProblems(owner, { description: directive.description, tags: directive.jsdocTags }));
      const cls = entry.classOf(directive.name);
      const detail = templateDetailOf(directive);
      if (cls === undefined) return { ...slot, ...detail };
      const reference = referenceOf(program.getTypeChecker(), directive, cls, entry, owner, problems);
      const facts = contextFactsOf(program, cls, owner, problems);
      return { ...slot, ...detail, ...facts, ...(reference === undefined ? {} : { reference }) };
    });
  }
}
