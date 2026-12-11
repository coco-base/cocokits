import type { NoOptions } from './option-types';

/**
 * The components the theme supports with no options of their own (the field or the box that holds each places it).
 * Not an interface: an interface has no index signature, which `ThemeConfig` needs.
 */
export type NoOptionsComponentsConfig = Readonly<{
  readonly 'badge-container': NoOptions;
  readonly breadcrumb: NoOptions;
  readonly 'checkbox-group': NoOptions;
  readonly 'field-error': NoOptions;
  readonly 'file-upload': NoOptions;
  readonly hint: NoOptions;
  readonly label: NoOptions;
  readonly leading: NoOptions;
  readonly popover: NoOptions;
  readonly prefix: NoOptions;
  readonly suffix: NoOptions;
  readonly trailing: NoOptions;
}>;

/** The empty options of those components, spread into the theme config. */
export const noOptionsComponents: NoOptionsComponentsConfig = {
  'badge-container': {},
  breadcrumb: {},
  'checkbox-group': {},
  'field-error': {},
  'file-upload': {},
  hint: {},
  label: {},
  leading: {},
  popover: {},
  prefix: {},
  suffix: {},
  trailing: {},
};
