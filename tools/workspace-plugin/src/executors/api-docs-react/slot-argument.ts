import ts from 'typescript';
import { docOfNode, oneLine } from '../api-docs-common/jsdoc';
import {
  enclosingTypeOf,
  fieldsOfMembers,
  objectMembersOf,
  slotFactsOf,
  type SlotFacts,
} from '../api-docs-common/scope';
import { paragraphsOf, tagsOf } from '../api-docs-common/tags';
import { namedTagTextsOf, typeParamsOf } from '../api-docs-common/type-params';
import type { TagEntry } from '../api-docs-common/types';

/**
 * The argument of a slot typed `(name: S) => ReactNode`. Its name is the name of the parameter. An object is written
 * as the members of `S`, each with its TSDoc (a missing one is a problem), with its type. Any other value is one field
 * named after the parameter, with the text of the `@param` tag of the prop. A `@cckParity` reason on the prop says the
 * function form is this framework's own, so that field is written with `semanticId: 'none'`.
 */
export function slotArgumentOf(
  program: ts.Program,
  fn: ts.FunctionTypeNode,
  owner: string,
  problems: string[],
  tags: readonly TagEntry[],
): SlotFacts {
  const parameter = fn.parameters[0];
  if (parameter?.type === undefined) return {};
  if (!ts.isIdentifier(parameter.name)) {
    problems.push(`${owner}: name the parameter of the function type for what it holds`);
    return {};
  }
  const checker = program.getTypeChecker();
  const name = parameter.name.text;
  const type = checker.getTypeFromTypeNode(parameter.type);
  const written = ts.isTypeLiteralNode(parameter.type)
    ? checker.typeToString(type, fn, ts.TypeFormatFlags.NoTruncation)
    : oneLine(parameter.type.getText());
  const props = enclosingTypeOf(fn);
  const declared = props === undefined ? [] : typeParamsOf(props, docOfNode(props), props.name.text);
  const members = objectMembersOf(program, type);
  if (members.length > 0) {
    const scope = fieldsOfMembers(checker, members, fn, owner, problems);
    return slotFactsOf({ scope, letName: name, letType: written }, declared);
  }
  const text = namedTagTextsOf({ description: '', tags }, 'param').get(name);
  if (text === undefined)
    problems.push(`${owner}: the function parameter "${name}" needs a "@param ${name} - ..." tag`);
  const frameworkOnly = tagsOf(tags, 'cckParity').some((reason) => reason !== '');
  const field = {
    name,
    type: written,
    description: paragraphsOf(text ?? '')[0] ?? '',
    ...(frameworkOnly ? { semanticId: 'none' as const } : {}),
  };
  return slotFactsOf({ scope: [field], letName: name }, declared);
}
