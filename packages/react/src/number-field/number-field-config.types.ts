import type { NumberFieldRootProps } from './number-field.types';

/**
 * The config of the Number field: the defaults that every Number field below a provider takes for the props it does not
 * set. The key is a prop of `NumberField.Root` and means the same there.
 */
export type NumberFieldConfig = Pick<NumberFieldRootProps, 'labels'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Number field, as the app-wide `numberField` key. */
    readonly numberField?: NumberFieldConfig | undefined;
  }
}
