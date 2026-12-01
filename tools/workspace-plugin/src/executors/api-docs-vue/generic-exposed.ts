import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';

interface Helpers {
  inferComponentExposed: (typeChecker: TypeChecker, componentType: ComponentType) => unknown;
}
interface ComponentType {
  getCallSignatures(): readonly { parameters: readonly unknown[] }[];
}
interface TypeChecker {
  getTypeOfSymbol(symbol: unknown): { getNonNullableType(): unknown };
}

/**
 * A generic Vue component is a call signature `(props, ctx, expose?, setup?)`. The package `vue-component-meta`
 * reads the exposed members from the call signature of the `expose` parameter, which is optional (`| undefined`), so
 * it finds none. This reads the type without `undefined`, so the exposed members of a generic component are listed.
 * It does not change the result for a component that is not generic.
 *
 * It replaces `inferComponentExposed` on the helpers module that `vue-component-meta` loads from `root`; call the
 * function it returns when the extraction is over, which puts the original back.
 *
 * @param root - The workspace root.
 * @returns The function that restores the original helper.
 * @throws When the helpers module has no `inferComponentExposed`, as in a version of `vue-component-meta` that
 * changed its internals.
 */
export function readExposedOfGenericComponents(root: string): () => void {
  const requireFromRoot = createRequire(resolve(root, 'package.json'));
  const packageFolder = dirname(requireFromRoot.resolve('vue-component-meta'));
  const helpers = requireFromRoot(join(packageFolder, 'lib', 'helpers')) as Partial<Helpers>;
  const original = helpers.inferComponentExposed;
  if (typeof original !== 'function') {
    const { version } = requireFromRoot('vue-component-meta/package.json') as { version: string };
    throw new Error(`vue-component-meta@${version} has no inferComponentExposed helper to read the exposed members`);
  }
  helpers.inferComponentExposed = (typeChecker, componentType) => {
    const exposed = original(typeChecker, componentType);
    if (exposed !== undefined) return exposed;
    const signature = componentType.getCallSignatures()[0];
    const parameter = signature?.parameters[2];
    if (parameter === undefined) return undefined;
    const expose = typeChecker.getTypeOfSymbol(parameter).getNonNullableType() as {
      getCallSignatures(): readonly { getParameters(): readonly unknown[] }[];
    };
    const first = expose.getCallSignatures()[0]?.getParameters()[0];
    return first === undefined ? undefined : typeChecker.getTypeOfSymbol(first);
  };
  return () => {
    helpers.inferComponentExposed = original;
  };
}
