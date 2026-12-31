import ts from 'typescript';
import { docOfSymbol } from '../api-docs-common/jsdoc';
import { valuesOf } from '../api-docs-common/tags';
import { checkProse } from '../api-docs-common/text-rules';
import type { ApiValueJson } from '../api-docs-common/types';

/** The options whose values need no text: the name of the value says it (`md`, `danger`). */
const SELF_EXPLAINED = ['size', 'width', 'cck-color'];

/** What this file reads from a checked `ThemeOption`. */
interface OptionValues {
  readonly attrName: string;
  readonly values: readonly (string | boolean)[];
}

/** Gives the symbol of a theme option by component and option name. */
type FindOption = (component: string, option: string) => ts.Symbol | undefined;

/** Finds the options in the declared type of the exported `ThemeConfig`; their doc comments hold the texts. */
function optionFinder(program: ts.Program, typesFile: string, configName: string): FindOption {
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(typesFile);
  const module = source && checker.getSymbolAtLocation(source);
  const config = module && checker.getExportsOfModule(module).find((symbol) => symbol.name === configName);
  const components = config && checker.getTypeOfSymbol(config).getProperty('components');
  return (component, option) => {
    const options = components && checker.getTypeOfSymbol(components).getProperty(component);
    return options && checker.getTypeOfSymbol(options).getProperty(option);
  };
}

function checkTexts(label: string, option: OptionValues, texts: readonly ApiValueJson[], problems: string[]): void {
  const values = option.values.map(String);
  for (const { value, description } of texts) {
    if (!values.includes(value)) problems.push(`${label}: @cckValue "${value}" is not one of the values`);
    checkProse(`${label} @cckValue ${value}`, description, problems);
  }
  if (SELF_EXPLAINED.includes(option.attrName) || !option.values.some((value) => typeof value === 'string')) return;
  const missing = values.filter((value) => !texts.some((text) => text.value === value));
  if (missing.length > 0) problems.push(`${label}: no @cckValue for "${missing.join('", "')}"`);
}

/**
 * The options of a theme, each with the text of its values (`valueTexts`) when its doc comment has `@cckValue` tags.
 * The texts stay in the declaration files, so they add nothing to the theme at runtime. Throws when a value of an
 * option has no text, but for a size, a width, a color family and an option that is only `true` or `false`.
 *
 * @param components - The checked options by component name, without the part icons.
 * @param typesFile - The built declaration file of the theme's entry; without it no option has a text.
 * @param configName - The name of the exported `ThemeConfig`.
 */
export function withValueTexts(
  components: Readonly<Record<string, Readonly<Record<string, OptionValues>>>>,
  typesFile: string | undefined,
  configName: string,
): Record<string, Record<string, OptionValues & { valueTexts?: ApiValueJson[] }>> {
  const program = ts.createProgram({
    rootNames: typesFile === undefined ? [] : [typesFile],
    options: { module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, types: [] },
  });
  const find: FindOption = typesFile === undefined ? () => undefined : optionFinder(program, typesFile, configName);
  const problems: string[] = [];
  const result = Object.entries(components).map(([component, options]) => {
    const entries = Object.entries(options).map(([name, option]) => {
      const label = `${component}.${name}`;
      const { tags } = docOfSymbol(program.getTypeChecker(), find(component, name));
      const valueTexts = valuesOf(tags, label, problems);
      checkTexts(label, option, valueTexts, problems);
      return [name, valueTexts.length === 0 ? option : { ...option, valueTexts }] as const;
    });
    return [component, Object.fromEntries(entries)] as const;
  });
  if (problems.length > 0) throw new Error(problems.join('\n'));
  return Object.fromEntries(result);
}
