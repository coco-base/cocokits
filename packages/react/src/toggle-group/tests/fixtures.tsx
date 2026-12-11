import { StrictMode, type ReactElement } from 'react';
import { Toggle } from '../../toggle';
import { ToggleGroup, type ToggleGroupChangeDetails, type ToggleGroupProps } from '../index';

/** The value of the group in any mode. */
export type GroupValue = string | readonly string[] | null;

/** Props of {@link Example}: the group props with a value of any mode. */
export type ExampleProps = Omit<ToggleGroupProps, 'value' | 'defaultValue' | 'onValueChange' | 'multiple'> & {
  readonly multiple?: boolean;
  readonly value?: GroupValue;
  readonly defaultValue?: GroupValue;
  readonly onValueChange?: (value: GroupValue, details: ToggleGroupChangeDetails) => void;
  readonly lockItalic?: boolean;
  readonly strictMode?: boolean;
};

/** Three Toggles in a group, the second one optionally disabled, between two buttons of the page. */
export function Example({ lockItalic = false, strictMode = true, ...group }: ExampleProps): ReactElement {
  const content = (
    <>
      <button>before</button>
      <ToggleGroup aria-label="Format" {...(group as ToggleGroupProps)}>
        <Toggle value="bold">Bold</Toggle>
        <Toggle value="italic" disabled={lockItalic}>
          Italic
        </Toggle>
        <Toggle value="underline">Underline</Toggle>
      </ToggleGroup>
      <button>after</button>
    </>
  );
  return strictMode ? <StrictMode>{content}</StrictMode> : content;
}

/** The pressed state of every Toggle, as `aria-pressed` or `aria-checked` reads. */
export function pressedNames(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>('.cck-toggle')]
    .filter((element) => (element.getAttribute('aria-pressed') ?? element.getAttribute('aria-checked')) === 'true')
    .map((element) => element.textContent);
}
