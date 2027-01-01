import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { NO_DOC, docOfNode, oneLine } from '../api-docs-common/jsdoc';
import {
  fieldsOfLiteral,
  fieldsOfMembers,
  slotFactsOf,
  type ScopeFields,
  type SlotFacts,
} from '../api-docs-common/scope';
import { placeAt, placeOf } from '../api-docs-common/places';
import { typeParamsOf } from '../api-docs-common/type-params';
import type { ApiTypeParamJson } from '../api-docs-common/types';

/** What the slots of a `.vue` file are read with. */
export interface SlotSources {
  /** The program of the package; the types a script imports are read from it. */
  readonly program: ts.Program | undefined;
  /** The absolute path of the `.vue` file. */
  readonly file: string;
  /** The component, as a template writes it. */
  readonly name: string;
  /** The exported `<Name>Props` of the component. */
  readonly props: ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined;
}

/** A script block: its attributes, which may hold a `>` in quotes, and its text. */
const SCRIPT = /<script((?:"[^"]*"|'[^']*'|[^'">])*)>([\s\S]*?)<\/script>/;

/** The type parameters in scope of the slots: those of the props type, then those of the `generic` attribute. */
function typeParamsInScope(sources: SlotSources, attributes: string): ApiTypeParamJson[] {
  const { props, name } = sources;
  const generic = /\sgeneric=(?:"([^"]*)"|'([^']*)')/.exec(attributes);
  const text = generic?.[1] ?? generic?.[2] ?? '';
  const [alias] =
    text === ''
      ? []
      : ts.createSourceFile('generic.ts', `type Generic<${text}> = 0;`, ts.ScriptTarget.Latest, true).statements;
  return [
    ...(props === undefined ? [] : typeParamsOf(props, docOfNode(props), props.name.text)),
    ...(alias !== undefined && ts.isTypeAliasDeclaration(alias) ? typeParamsOf(alias, NO_DOC, name) : []),
  ];
}

/** The module a name of the script comes from, and the name that module exports it by. */
function importOf(script: ts.SourceFile, name: string): { module: string; exported: string } | undefined {
  for (const statement of script.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings === undefined || !ts.isNamedImports(bindings)) continue;
    const found = bindings.elements.find((element) => element.name.text === name);
    if (found !== undefined)
      return { module: statement.moduleSpecifier.text, exported: (found.propertyName ?? found.name).text };
  }
  return undefined;
}

/** The interface or type alias a type reference of the script names, read through the `import` of the script. */
function importedType(
  sources: SlotSources,
  reference: ts.TypeReferenceNode,
): ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined {
  const { program, file } = sources;
  const from = importOf(reference.getSourceFile(), reference.typeName.getText());
  if (program === undefined || from === undefined) return undefined;
  const { resolvedModule } = ts.resolveModuleName(from.module, file, program.getCompilerOptions(), ts.sys);
  const source = resolvedModule && program.getSourceFile(resolvedModule.resolvedFileName);
  const checker = program.getTypeChecker();
  const module = source && checker.getSymbolAtLocation(source);
  const exported = module && checker.getExportsOfModule(module).find((item) => item.name === from.exported);
  const target = exported && exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
  return target?.declarations?.find(
    (item): item is ts.InterfaceDeclaration | ts.TypeAliasDeclaration =>
      ts.isInterfaceDeclaration(item) || ts.isTypeAliasDeclaration(item),
  );
}

/** A type argument as it stands inside another type: in parentheses when the type around it would split it. */
const asArgument = (text: string): string => (/[|&]|=>|^(?:readonly|keyof)\s/.test(text) ? `(${text})` : text);

/**
 * The type text with the type parameters of `declaration` replaced by the arguments of the reference, else by their
 * defaults (`readonly V[]` of `RowState<V>` is `readonly T[]` for `RowState<T>`). The script is outside the program, so
 * the checker cannot do it.
 */
function withArguments(
  type: string,
  declaration: ts.InterfaceDeclaration | ts.TypeAliasDeclaration,
  reference: ts.TypeReferenceNode,
): string {
  const written = new Map(
    (declaration.typeParameters ?? []).flatMap((parameter, index) => {
      const argument = reference.typeArguments?.[index] ?? parameter.default;
      return argument === undefined ? [] : [[parameter.name.text, oneLine(argument.getText())] as const];
    }),
  );
  const whole = written.get(type);
  if (whole !== undefined) return whole;
  return type.replace(/'[^']*'|"[^"]*"|[\w$]+/g, (word) => {
    const argument = written.get(word);
    return argument === undefined ? word : asArgument(argument);
  });
}

/** The fields of a named type of a slot, or undefined when they cannot be read. */
function fieldsOfNamed(
  sources: SlotSources,
  reference: ts.TypeReferenceNode,
  owner: string,
  problems: string[],
): ScopeFields | undefined {
  const declaration = importedType(sources, reference);
  const checker = sources.program?.getTypeChecker();
  if (declaration === undefined || checker === undefined) return undefined;
  const members = checker.getTypeAtLocation(declaration.name).getProperties();
  if (members.length === 0) return undefined;
  return fieldsOfMembers(checker, members, declaration, owner, problems).map((field) =>
    placeAt({ ...field, type: withArguments(field.type, declaration, reference) }, placeOf(field)),
  );
}

/** The parameter of a slot declared as `name?(props: { … }): unknown` or `name: (props: { … }) => unknown`. */
function slotParameter(member: ts.TypeElement): ts.ParameterDeclaration | undefined {
  if (ts.isMethodSignature(member)) return member.parameters[0];
  return ts.isPropertySignature(member) && member.type !== undefined && ts.isFunctionTypeNode(member.type)
    ? member.type.parameters[0]
    : undefined;
}

/**
 * The facts of one slot. An object type without a name gives separate fields, which a template takes apart. A named
 * type is one value: the slot has the name of the parameter, the type and its fields.
 */
function factsOf(
  sources: SlotSources,
  member: ts.TypeElement,
  owner: string,
  declared: readonly ApiTypeParamJson[],
  problems: string[],
): SlotFacts {
  const parameter = slotParameter(member);
  const type = parameter?.type;
  if (parameter === undefined || type === undefined) return {};
  if (ts.isTypeLiteralNode(type)) return slotFactsOf({ scope: fieldsOfLiteral(type, owner, problems) }, declared);
  if (!ts.isTypeReferenceNode(type)) return {};
  const letName = parameter.name.getText();
  if (letName === 'props') {
    problems.push(`${owner}: name the parameter "props" for what it holds; the page shows it as the slot argument`);
  }
  const scope = fieldsOfNamed(sources, type, owner, problems);
  if (scope === undefined) {
    problems.push(
      `${owner}: the fields of the slot type "${type.typeName.getText()}" cannot be read; import an interface or an object type with fields`,
    );
    return {};
  }
  return slotFactsOf({ scope, letName, letType: oneLine(type.getText()) }, declared);
}

/**
 * What each slot of the `defineSlots<{ … }>()` call of a `.vue` file gives its content, by slot name. A field without
 * TSDoc, a named argument called `props` and a named type that cannot be read add a problem.
 */
export function vueSlotScopes(sources: SlotSources, problems: string[]): Map<string, SlotFacts> {
  const [, attributes = '', text = ''] = SCRIPT.exec(readFileSync(sources.file, 'utf8')) ?? [];
  const found = new Map<string, SlotFacts>();
  const declared = typeParamsInScope(sources, attributes);
  const visit = (node: ts.Node): void => {
    const literal =
      ts.isCallExpression(node) && node.expression.getText() === 'defineSlots' ? node.typeArguments?.[0] : undefined;
    if (literal !== undefined && ts.isTypeLiteralNode(literal)) {
      for (const member of literal.members) {
        const name = member.name?.getText();
        if (name !== undefined)
          found.set(name, factsOf(sources, member, `${sources.name}.${name}`, declared, problems));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile('slots.ts', text, ts.ScriptTarget.Latest, true));
  return found;
}
