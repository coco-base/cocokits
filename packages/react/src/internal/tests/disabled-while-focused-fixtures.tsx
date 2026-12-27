import type { ReactElement } from 'react';
import { Autocomplete } from '../../autocomplete';
import { Checkbox } from '../../checkbox';
import { ChipList } from '../../chip-list';
import { FileUpload } from '../../file-upload';
import { FormField } from '../../form-field';
import { Input } from '../../input';
import { Label } from '../../label';
import { NumberField } from '../../number-field';
import { Select } from '../../select';
import { Slider } from '../../slider';
import { Switch } from '../../switch';
import { Textarea } from '../../textarea';
import { strict } from './choice-fixtures';

/** A control that can be disabled while it has the focus. */
export interface Row {
  readonly name: string;
  /** The element inside the control that takes the focus. */
  readonly target: string;
  /** The part with `data-focused`; without it only the FormField shows the fact. */
  readonly root?: string;
  readonly control: (props: { readonly disabled: boolean; readonly onBlur?: (() => void) | undefined }) => ReactElement;
}

/** Every control that keeps the focused fact itself. */
export const rows: readonly Row[] = [
  {
    name: 'Input',
    target: 'input',
    root: '.cck-input',
    control: ({ disabled, onBlur }) => <Input onBlur={onBlur} disabled={disabled} />,
  },
  {
    name: 'Textarea',
    target: 'textarea',
    root: '.cck-textarea',
    control: ({ disabled, onBlur }) => <Textarea onBlur={onBlur} disabled={disabled} />,
  },
  {
    name: 'Checkbox',
    target: 'input',
    root: '.cck-checkbox',
    control: ({ disabled, onBlur }) => <Checkbox onBlur={onBlur} disabled={disabled} />,
  },
  {
    name: 'Switch',
    target: 'input',
    root: '.cck-switch',
    control: ({ disabled, onBlur }) => <Switch onBlur={onBlur} disabled={disabled} />,
  },
  {
    name: 'NumberField',
    target: 'input',
    root: '.cck-number-field',
    control: ({ disabled, onBlur }) => (
      <NumberField.Root disabled={disabled}>
        <NumberField.Input onBlur={onBlur} />
      </NumberField.Root>
    ),
  },
  {
    name: 'ChipList',
    target: 'input[type="text"]',
    root: '.cck-chip-list',
    control: ({ disabled, onBlur }) => <ChipList onBlur={onBlur} disabled={disabled} />,
  },
  {
    name: 'FileUpload',
    target: 'button',
    root: '.cck-file-upload',
    control: ({ disabled, onBlur }) => (
      <FileUpload.Root onBlur={onBlur} disabled={disabled}>
        <FileUpload.Trigger>Choose</FileUpload.Trigger>
      </FileUpload.Root>
    ),
  },
  {
    name: 'Slider',
    target: 'input[type="range"]',
    root: '.cck-slider',
    control: ({ disabled, onBlur }) => (
      <Slider.Root onBlur={onBlur} disabled={disabled}>
        <Slider.Track>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>
    ),
  },
  {
    name: 'Select',
    target: 'button',
    control: ({ disabled, onBlur }) => (
      <Select.Root disabled={disabled}>
        <Select.Trigger onBlur={onBlur}>
          <Select.Value placeholder="Pick" />
        </Select.Trigger>
      </Select.Root>
    ),
  },
  {
    name: 'Autocomplete',
    target: 'input',
    control: ({ disabled, onBlur }) => (
      <Autocomplete.Root disabled={disabled}>
        <Autocomplete.Input onBlur={onBlur} />
      </Autocomplete.Root>
    ),
  },
];

/** What disables the control. */
export type Source = 'own prop' | 'FormField' | 'fieldset';
/** Every way to disable a control. */
export const sources: readonly Source[] = ['own prop', 'FormField', 'fieldset'];
/** Every control with every source of its disabled state. */
export const table: readonly (Row & { readonly source: Source })[] = rows.flatMap((row) =>
  sources.map((source) => ({ ...row, source })),
);

/** The control in a FormField in a fieldset. */
export const tree = ({ control }: Row, source: Source, disabled: boolean, onBlur?: () => void): ReactElement =>
  strict(
    <fieldset disabled={source === 'fieldset' && disabled}>
      <FormField data-testid="field" label={<Label>Name</Label>} disabled={source === 'FormField' && disabled}>
        {control({ disabled: source === 'own prop' && disabled, onBlur })}
      </FormField>
    </fieldset>,
  );
