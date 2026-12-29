import { h, type Component, type VNode } from 'vue';
import { AutocompleteInput, AutocompleteRoot } from '../../autocomplete';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { ChipList } from '../../chip-list';
import { FileUploadRoot, FileUploadTrigger } from '../../file-upload';
import { FormField } from '../../form-field';
import { Input } from '../../input';
import { Label } from '../../label';
import { NumberFieldInput, NumberFieldRoot } from '../../number-field';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { SelectRoot, SelectTrigger, SelectValue } from '../../select';
import { SliderRoot, SliderThumb, SliderTrack } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';

/** The props the test gives the control: what locks it, and the listener of its `blur`. */
export type ControlProps = Record<string, unknown>;

/** A form control that can lose the focus while it is disabled. */
export interface Row {
  readonly name: string;
  /** The element inside the control that takes the focus. */
  readonly target: string;
  readonly control: (props: ControlProps) => VNode;
  /** Whether a part or the FormField shows `data-focused`. */
  readonly showsFocus: boolean;
  /** Whether the control has a touched fact of its own. */
  readonly tracksTouched: boolean;
}

const row = (name: string, target: string, control: Row['control'], facts: Partial<Row> = {}): Row => ({
  name,
  target,
  control,
  showsFocus: true,
  tracksTouched: true,
  ...facts,
});

const single = (component: Component, props: ControlProps, text?: string): VNode =>
  h(component, props, text === undefined ? undefined : () => text);

/** Two items in a group. */
export const pair = (component: Component, first: ControlProps = {}): VNode[] => [
  h(component, { value: 'a', ...first }, () => 'A'),
  h(component, { value: 'b' }, () => 'B'),
];

const chips = [
  { value: 'a', selected: false },
  { value: 'b', removable: false },
];

/** The controls that also have a read-only state which a test can set with the `readonly` prop. */
export const lockableRows: readonly Row[] = [
  row('Input', 'input', (props) => single(Input as Component, props)),
  row('Textarea', 'textarea', (props) => single(Textarea as Component, props)),
  row('Checkbox', 'input', (props) => single(Checkbox as Component, props)),
  row('Switch', 'input', (props) => single(Switch as Component, props)),
  row('NumberField', 'input', (props) => h(NumberFieldRoot, props, () => h(NumberFieldInput))),
  row('ChipList', 'input[type="text"]', (props) => single(ChipList as Component, props)),
  row('FileUpload', 'button', (props) => h(FileUploadRoot, props, () => h(FileUploadTrigger, null, () => 'Choose'))),
  row('Slider', 'input', (props) => h(SliderRoot, props, () => h(SliderTrack, null, () => h(SliderThumb)))),
  row('Select', 'button', (props) =>
    h(SelectRoot as Component, props, () => h(SelectTrigger, null, () => h(SelectValue, { placeholder: 'Pick' }))),
  ),
  // The Root emits no `blur`: the listener belongs to the input.
  row('Autocomplete', 'input', ({ onBlur, ...props }) =>
    h(AutocompleteRoot as Component, props, () => h(AutocompleteInput as Component, { onBlur })),
  ),
];

/** Every form control, and the groups with the focus in an item. */
export const rows: readonly Row[] = [
  ...lockableRows,
  row('ChipList, content button of a chip', '.cck-chip button', (props) =>
    h(ChipList as Component, { defaultValue: chips, ...props }),
  ),
  row('Radio', 'input', (props) => single(Radio as Component, { value: 'a', name: 'plan', ...props }), {
    showsFocus: false,
    tracksTouched: false,
  }),
  row('Toggle', 'button', (props) => single(Toggle as Component, props, 'Bold'), {
    showsFocus: false,
    tracksTouched: false,
  }),
  row('RadioGroup', 'input', (props) => h(RadioGroup, props, () => pair(Radio as Component)), { showsFocus: false }),
  row('CheckboxGroup', 'input', (props) => h(CheckboxGroup, props, () => pair(Checkbox as Component))),
  row('ToggleGroup', 'button', (props) => h(ToggleGroup as Component, props, () => pair(Toggle as Component)), {
    showsFocus: false,
  }),
];

/** What disables the control. */
export type Source = 'own prop' | 'FormField' | 'fieldset';
/** Every way to disable a control. */
export const sources: readonly Source[] = ['own prop', 'FormField', 'fieldset'];

/** The control in a FormField in a fieldset, beside a button that is outside. `lock` names the prop that locks. */
export const tree = (
  control: Row['control'],
  source: Source,
  isLocked: boolean,
  props: ControlProps = {},
  lock: 'disabled' | 'readonly' = 'disabled',
): VNode[] => [
  h('fieldset', { disabled: source === 'fieldset' && isLocked }, [
    h(
      FormField,
      { 'data-testid': 'field', ...(source === 'FormField' && { [lock]: isLocked }) },
      {
        label: () => h(Label, null, () => 'Name'),
        default: () => control({ ...props, ...(source === 'own prop' && isLocked && { [lock]: true }) }),
      },
    ),
  ]),
  h('button', { type: 'button' }, 'after'),
];
