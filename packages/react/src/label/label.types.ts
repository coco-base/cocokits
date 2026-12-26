import type { ComponentPropsWithRef, ReactNode } from 'react';

/**
 * Props of the {@link Label}. Native `label` props pass through, and `ref` reaches the element. The element is
 * always a `<label>`, so there is no `render`.
 */
export interface LabelProps extends Omit<ComponentPropsWithRef<'label'>, 'color' | 'children'> {
  /**
   * The text of the label, which names the control. When not set, the label is empty.
   *
   * @example
   * <Label htmlFor="email">Email address</Label>
   */
  readonly children?: ReactNode;
  /**
   * The id of the control that the label names. When not set, a label inside a `FormField` takes the id of the CocoKits
   * control of the field, unless that control is a group.
   *
   * @remarks A control that is a group, such as a Toggle group or a Date field, gets no `htmlFor`. It takes its name
   * from the label through `aria-labelledby`. Outside a field, the label points at nothing. A value you pass always
   * wins.
   *
   * @cckSemantic label.for
   * @cckParity Spelled `htmlFor`, as the native `for` attribute.
   */
  readonly htmlFor?: string | undefined;
}
