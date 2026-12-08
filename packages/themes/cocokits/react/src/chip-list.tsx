'use client';

import { useContext, useMemo, type ReactElement } from 'react';
import {
  ChipList as BaseChipList,
  type ChipListEntry,
  type ChipListProps as BaseChipListProps,
} from '@cocokits/react/chip-list';
import { ThemeOptionsProvider } from '@cocokits/react-core';
import { resolveInheritedValue, type CocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { ChipListThemeContext, FormFieldThemeContext } from './theme-contexts';

type ChipListOptions = CocokitsThemeConfig['components']['chip-list'];

/** The `size` values of the cocokits theme. */
export type ChipListSize = ChipListOptions['size']['values'][number];

/** Props of the themed {@link ChipList}: the base props plus the cocokits `size`. */
export interface ChipListProps<T extends ChipListEntry = string> extends BaseChipListProps<T> {
  /**
   * Height of its text box and its row. Inside a `FormField` it takes the size of the field.
   */
  readonly size?: ChipListSize | null | undefined;
}

function ThemedChipList<T extends ChipListEntry = string>({ size, ...props }: ChipListProps<T>): ReactElement {
  const field = useContext(FormFieldThemeContext);
  const resolved = resolveInheritedValue(size, field.size);
  const parent = useMemo(() => ({ size: resolved }), [resolved]);
  return (
    <ChipListThemeContext value={parent}>
      <ThemeOptionsProvider componentName="chip-list" options={{ size: resolved }}>
        <BaseChipList {...props} />
      </ThemeOptionsProvider>
    </ChipListThemeContext>
  );
}

/** The themed {@link ChipList} component and its `displayName`. */
interface ChipListComponent {
  <T extends ChipListEntry = string>(props: ChipListProps<T>): ReactElement;
  displayName: string;
}

/**
 * The cocokits ChipList. It renders the base ChipList and supplies `size` to it, which renders `data-size` on the
 * root; the theme sizes the row and the text box from it. The chips the list renders keep the size of a chip; a
 * `Chip` you write inside the list takes the size of the list. The
 * option resolves in order: the prop, then the size of the `FormField` around it, then the `ThemeProvider` override,
 * then the config default; `null` removes the attribute. The theme needs a `ThemeProvider`.
 *
 * @example
 * <ChipList size="lg" aria-label="Toppings" defaultValue={['Ham']} />
 * @cckPart root
 */
export const ChipList: ChipListComponent = Object.assign(ThemedChipList, { displayName: 'ChipList' });
