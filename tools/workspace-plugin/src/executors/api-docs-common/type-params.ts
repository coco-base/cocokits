import type ts from 'typescript';
import { oneLine, type TsDocText } from './jsdoc';
import { tagsOf, withoutLinks } from './tags';
import type { ApiTypeParamJson } from './types';

/** A tag text with links as plain text, on one line. */
export const plainText = (text: string): string => oneLine(withoutLinks(text));

/** The texts of a `@param` or `@typeParam` tag by name; a tag text starts with the name and may continue after a dash. */
export function namedTagTextsOf(doc: TsDocText, tag: 'param' | 'typeParam'): Map<string, string> {
  const texts = new Map<string, string>();
  for (const text of tagsOf(doc.tags, tag)) {
    const match = /^(\S+)\s+(?:-\s+)?(\S[\s\S]*)$/.exec(text);
    if (match !== null) texts.set(match[1] ?? '', plainText(match[2] ?? ''));
  }
  return texts;
}

/** A declaration that can have type parameters: a function, a class, an interface or a type alias. */
export interface Generic {
  readonly typeParameters?: readonly ts.TypeParameterDeclaration[] | undefined;
}

/**
 * The type parameters a declaration introduces, each with its constraint and its `@typeParam` text. The text is empty
 * without the tag, unless `owner`, the name of the declaration, is given: it then says where you write the type, with
 * the constraint and the default.
 */
export function typeParamsOf(declaration: Generic, doc: TsDocText, owner?: string): ApiTypeParamJson[] {
  const texts = namedTagTextsOf(doc, 'typeParam');
  const parameters = declaration.typeParameters ?? [];
  const usage = `\`${owner ?? ''}<${parameters.map((parameter) => parameter.name.text).join(', ')}>\``;
  const placeTextOf = (parameter: ts.TypeParameterDeclaration): string => {
    const constraint =
      parameter.constraint === undefined ? '' : ` It must be a \`${oneLine(parameter.constraint.getText())}\`.`;
    const fallback =
      parameter.default === undefined ? '' : ` When not set, it is \`${oneLine(parameter.default.getText())}\`.`;
    return `the type you write in its place in ${usage}.${constraint}${fallback}`;
  };
  return parameters.map((parameter) => ({
    name: parameter.name.text,
    ...(parameter.constraint === undefined ? {} : { constraint: oneLine(parameter.constraint.getText()) }),
    description: texts.get(parameter.name.text) ?? (owner === undefined ? '' : placeTextOf(parameter)),
  }));
}

/** Whether a type text names a type parameter, outside quoted text. */
export const namesTypeParam = (text: string, name: string): boolean =>
  text
    .replace(/'[^']*'|"[^"]*"/g, '')
    .split(/[^\w$]+/)
    .includes(name);

/** The type parameters that the type texts name, in order of declaration; the first of a name wins. */
export function namedTypeParams(texts: readonly string[], declared: readonly ApiTypeParamJson[]): ApiTypeParamJson[] {
  return declared.filter(
    (parameter, index) =>
      declared.findIndex((other) => other.name === parameter.name) === index &&
      texts.some((text) => namesTypeParam(text, parameter.name)),
  );
}
