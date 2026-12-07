'use client';

import type { MouseEvent, PointerEvent, ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { SvgIcon } from '../svg-icon';
import { useTimePickerContext } from './time-picker-context';

/** Props of {@link TimePickerOptions}. */
interface TimePickerOptionsProps {
  /** The name of the icon of the selected mark, `undefined` while the part shows none. */
  readonly indicatorIcon: string | undefined;
}

/**
 * The options of the list: one `option` for each item, with its selected mark and its text. The handlers get the
 * native events, which the machine reads.
 *
 * @param props - The icon name.
 * @returns The options.
 */
export function TimePickerOptions({ indicatorIcon }: TimePickerOptionsProps): ReactElement {
  const { state, parts, theme } = useTimePickerContext('TimePicker.Content');
  return (
    <>
      {state.items.map((item) => {
        const option = parts.option(item);
        const selected = option['data-selected'] !== undefined;
        return (
          <div
            key={item.key}
            {...theme.option}
            {...toReactProps(option)}
            onClick={(event: MouseEvent) => {
              option.onClick(event.nativeEvent);
            }}
            onPointerMove={(event: PointerEvent) => {
              option.onPointerMove(event.nativeEvent);
            }}
          >
            <span {...theme.optionIndicator} {...toReactProps(parts.optionIndicator)}>
              {selected && indicatorIcon !== undefined ? <SvgIcon iconName={indicatorIcon} /> : null}
            </span>
            <span {...theme.optionContent} {...toReactProps(parts.optionContent)}>
              {item.label}
            </span>
          </div>
        );
      })}
    </>
  );
}
