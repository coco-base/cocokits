/** A two-state option: its `data-*` is present when true and absent when false. */
export const BOOLEAN_VALUES = [true, false] as const;

/** One theme option: the `data-*` it renders, its values, default and the parts that carry it. */
export interface Option<V extends readonly (string | boolean)[], P extends readonly string[]> {
  readonly attrName: string;
  readonly values: V;
  readonly default: V[number];
  readonly partNames: P;
  readonly description: string;
}

/** An option on the root part only. */
export type RootOption<V extends readonly (string | boolean)[]> = Option<V, readonly ['root']>;

/** An option that renders nothing until the author gives it (`default: null`). */
export type OptionalOption<
  V extends readonly (string | boolean)[],
  P extends readonly string[] = readonly ['root'],
> = Omit<Option<V, P>, 'default'> & {
  readonly default: null;
};

/** An option on the content part only. */
export type ContentOption<V extends readonly (string | boolean)[]> = Option<V, readonly ['content']>;

/** An option on the viewport part only. */
export type ViewportOption<V extends readonly (string | boolean)[]> = Option<V, readonly ['viewport']>;

/** A component the theme supports with no options of its own (the field or the box that holds it places it). */
export type NoOptions = Record<string, never>;
