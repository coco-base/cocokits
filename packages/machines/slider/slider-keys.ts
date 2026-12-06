import type { SliderKeyBinding, SliderKeyInput, SliderLimits, SliderScale } from './slider.types';

/**
 * The handled keys, as data. The meta keyboard table has one row per `row`; Tab is native. The first row that
 * matches the key and the Shift state wins.
 */
export const sliderKeymap: readonly SliderKeyBinding[] = [
  {
    keys: ['ArrowRight', 'ArrowUp'],
    shift: false,
    action: { direction: 1, size: 'step' },
    row: 'Right Arrow, Up Arrow',
  },
  {
    keys: ['ArrowLeft', 'ArrowDown'],
    shift: false,
    action: { direction: -1, size: 'step' },
    row: 'Left Arrow, Down Arrow',
  },
  { keys: ['PageUp'], action: { direction: 1, size: 'large' }, row: 'Page Up / Page Down' },
  { keys: ['PageDown'], action: { direction: -1, size: 'large' }, row: 'Page Up / Page Down' },
  {
    keys: ['ArrowRight', 'ArrowUp'],
    shift: true,
    action: { direction: 1, size: 'large' },
    row: 'Shift + an arrow key',
  },
  {
    keys: ['ArrowLeft', 'ArrowDown'],
    shift: true,
    action: { direction: -1, size: 'large' },
    row: 'Shift + an arrow key',
  },
  { keys: ['Home'], action: { to: 'lowest' }, row: 'Home / End' },
  { keys: ['End'], action: { to: 'highest' }, row: 'Home / End' },
];

/**
 * Finds the row of a key. A key with Ctrl, Alt or Meta, or during an IME composition, has none.
 *
 * @param input - The key as the keyboard event reports it.
 * @returns The row, or `undefined` when the machine does not handle the key.
 */
export function getSliderKeyBinding(input: SliderKeyInput): SliderKeyBinding | undefined {
  if (input.isComposing === true || input.ctrlKey === true || input.altKey === true || input.metaKey === true) {
    return undefined;
  }
  const shift = input.shiftKey === true;
  return sliderKeymap.find(
    (binding) => binding.keys.includes(input.key) && (binding.shift === undefined || binding.shift === shift),
  );
}

/**
 * The number a key asks for: the current value moved by a step or the large step, or a limit of the thumb. The
 * caller snaps and clamps it.
 *
 * @param binding - The row from {@link getSliderKeyBinding}.
 * @param current - The value of the thumb.
 * @param limits - What the thumb may take now.
 * @param scale - The scale.
 * @returns The wanted number.
 */
export function getSliderKeyTarget(
  binding: SliderKeyBinding,
  current: number,
  limits: SliderLimits,
  scale: SliderScale,
): number {
  const { action } = binding;
  if ('to' in action) return action.to === 'lowest' ? limits.min : limits.max;
  return current + action.direction * (action.size === 'large' ? scale.largeStep : scale.step);
}
