import ts from 'typescript';
import { isOwn } from './expand-alias';
import { docOfNode, docOfSymbol, oneLine, tagLikeLineProblems, type TsDocText } from './jsdoc';
import { withoutUndefined } from './member';
import { placeAt } from './places';
import { checkParity, paragraphsOf } from './tags';
import { namedTypeParams, namesTypeParam } from './type-params';
import type { ApiSlotJson, ApiTypeParamJson } from './types';

/** The fields a slot gives its content. */
export type ScopeFields = NonNullable<ApiSlotJson['scope']>;
type ScopeField = ScopeFields[number];

/** What an extractor reads of the argument of a slot. */
export type SlotFacts = Pick<ApiSlotJson, 'scope' | 'letName' | 'letType' | 'typeParams'>;

/**
 * One scope field with its type text and its TSDoc. A field without TSDoc adds a problem, naming `owner`. A field
 * tagged `@cckSemantic none` exists in one framework by design and needs a `@cckParity` reason, else a problem; it is
 * written with `semanticId: 'none'`, as a member is.
 */
export function scopeFieldOf(
  name: string,
  type: string,
  doc: TsDocText,
  owner: string,
  problems: string[],
): ScopeField {
  const label = `${owner}: the scope field "${name}"`;
  const description = paragraphsOf(doc.description)[0] ?? '';
  if (description === '') problems.push(`${label} has no TSDoc description`);
  problems.push(...tagLikeLineProblems(label, doc));
  const frameworkOnly = checkParity(label, doc.tags, problems);
  return { name, type, description, ...(frameworkOnly ? { semanticId: 'none' as const } : {}) };
}

/** The scope a type literal declares, `{ /** The selected values. *\/ selected: string[] }`: one field per member. */
export function fieldsOfLiteral(literal: ts.TypeLiteralNode, owner: string, problems: string[]): ScopeFields {
  return literal.members.flatMap((member) => {
    if (!ts.isPropertySignature(member) || !ts.isIdentifier(member.name)) return [];
    const type = oneLine(member.type?.getText() ?? 'unknown');
    return [scopeFieldOf(member.name.text, type, docOfNode(member), owner, problems)];
  });
}

/**
 * The members of a type that is an object of ours. A type parameter, a list, a function, a primitive and an object
 * that only other packages declare (`Date`) have none: the content reads such a value as a whole.
 */
export function objectMembersOf(program: ts.Program, type: ts.Type): readonly ts.Symbol[] {
  const checker = program.getTypeChecker();
  if (type.flags & ts.TypeFlags.TypeParameter || type.getCallSignatures().length > 0) return [];
  if (checker.isArrayType(type) || checker.isTupleType(type)) return [];
  const members = type.getProperties();
  const isOurs = (member: ts.Symbol): boolean => member.declarations?.some((item) => isOwn(program, item)) ?? false;
  return members.some(isOurs) ? members : [];
}

const READ_FLAGS: ts.TypeFormatFlags =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope |
  ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType;

/** The interface or type alias around a node. */
export function enclosingTypeOf(node: ts.Node): ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined {
  return ts.findAncestor(
    node,
    (item): item is ts.InterfaceDeclaration | ts.TypeAliasDeclaration =>
      ts.isInterfaceDeclaration(item) || ts.isTypeAliasDeclaration(item),
  );
}

/**
 * The type text of a member as a reader at `at` writes it: the text of the source, so an alias keeps its name. When
 * the text names a type parameter of a type that `at` is not inside (the `V` of `RowState<V>`, read as `RowState<T>`),
 * it is the text of the checker, where the type parameter is the type argument.
 */
export function memberTypeTextOf(checker: ts.TypeChecker, member: ts.Symbol, at: ts.Node): string {
  const declaration = member.valueDeclaration ?? member.declarations?.[0];
  const written =
    declaration !== undefined && ts.isPropertySignature(declaration) && declaration.type !== undefined
      ? oneLine(declaration.type.getText())
      : undefined;
  const owner = declaration === undefined ? undefined : enclosingTypeOf(declaration);
  const isInside = owner !== undefined && ts.findAncestor(at, (item) => item === owner) !== undefined;
  const isGeneric =
    written !== undefined &&
    !isInside &&
    (owner?.typeParameters ?? []).some((parameter) => namesTypeParam(written, parameter.name.text));
  if (written !== undefined && !isGeneric) return written;
  const read = checker.typeToString(checker.getTypeOfSymbol(member), at, READ_FLAGS);
  return withoutUndefined(read, (member.flags & ts.SymbolFlags.Optional) === 0);
}

/** One scope field per member, each with the type text a reader at `at` writes ({@link memberTypeTextOf}). */
export function fieldsOfMembers(
  checker: ts.TypeChecker,
  members: readonly ts.Symbol[],
  at: ts.Node,
  owner: string,
  problems: string[],
): ScopeFields {
  return members.map((member) => {
    const type = memberTypeTextOf(checker, member, at);
    const field = scopeFieldOf(member.name, type, docOfSymbol(checker, member), owner, problems);
    return placeAt(field, member.valueDeclaration ?? member.declarations?.[0]);
  });
}

/**
 * The facts of a slot with the type parameters that its type texts name. `declared` are the type parameters in scope,
 * the nearest declaration first. A slot with nothing to read has no facts.
 */
export function slotFactsOf(facts: SlotFacts, declared: readonly ApiTypeParamJson[]): SlotFacts {
  const { scope = [], letType, ...rest } = facts;
  const texts = [...scope.map((field) => field.type), ...(letType === undefined ? [] : [letType])];
  const typeParams = namedTypeParams(texts, declared);
  return {
    ...(scope.length > 0 ? { scope } : {}),
    ...rest,
    ...(letType === undefined ? {} : { letType }),
    ...(typeParams.length > 0 ? { typeParams } : {}),
  };
}
