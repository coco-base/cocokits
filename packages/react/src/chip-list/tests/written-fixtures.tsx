import { useState, type ReactElement, type ReactNode } from 'react';
import { Chip } from '../../chip';
import { ChipList, type ChipListChangeDetails, type ChipListEntry, type ChipListProps } from '../index';

const textOf = (entry: ChipListEntry): string => (typeof entry === 'string' ? entry : entry.value);

/** A list the parent controls, with one written chip per value: the author's chips decide what shows. */
export function Written({
  initial = [],
  onChange,
  chip = () => ({ removable: true }),
  extra,
  ...rest
}: Omit<ChipListProps, 'value' | 'onValueChange' | 'children' | 'onChange'> & {
  readonly initial?: readonly ChipListEntry[];
  readonly onChange?: (value: readonly ChipListEntry[], details: ChipListChangeDetails) => void;
  readonly chip?: (entry: ChipListEntry, index: number) => Parameters<typeof Chip>[0];
  readonly extra?: ReactNode;
}): ReactElement {
  const [value, setValue] = useState<readonly ChipListEntry[]>(initial);
  return (
    <ChipList
      aria-label="Tags"
      {...rest}
      value={value}
      onValueChange={(next, details) => {
        setValue(next);
        onChange?.(next, details);
      }}
    >
      {value.map((entry, index) => (
        <Chip key={index} {...chip(entry, index)}>
          {textOf(entry)}
        </Chip>
      ))}
      {extra}
    </ChipList>
  );
}
