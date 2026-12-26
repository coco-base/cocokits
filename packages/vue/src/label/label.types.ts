/**
 * The visible label of a control. It renders a native `<label>`. Native attributes fall through to the root.
 *
 * Inside a FormField, `for` points at a CocoKits control that is one element, without your help. A control that is a
 * group, such as a Toggle group or a Date field, gets no `for`. It takes its name from the label through
 * `aria-labelledby`. A click on a label with a `for` focuses or activates the control. A `for` you write wins.
 *
 * Outside a field, or for another control, set `for` to the `id` of the control. A control that a `<label>` cannot
 * name uses `aria-labelledby` with the id of the label.
 *
 * While the control is required, the label ends with a `*` marker. Assistive technology does not read it, because
 * it announces the native `required`. `hideRequiredMarker` on the FormField hides the marker.
 *
 * @example
 * <Label for="email">Email address</Label>
 * <Input id="email" type="email" />
 *
 * @cckPart root
 * @cckPart requiredMarker
 */
export interface LabelProps {
  /**
   * The id of the control to label. When not set, inside a FormField it is the id of the CocoKits control of the
   * field, unless that control is a group.
   *
   * @remarks A control that is a group, such as a Toggle group or a Date field, gets no `for`. It takes its name from
   * the label through `aria-labelledby`. A value you set always wins.
   *
   * @cckSemantic label.for
   */
  readonly for?: string | undefined;
}
