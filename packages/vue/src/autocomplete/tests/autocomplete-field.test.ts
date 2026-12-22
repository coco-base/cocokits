// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { createSSRApp, defineComponent, h, nextTick, ref, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { AutocompleteContent, AutocompleteEmpty } from '../index';
import { fruits, mountView, ObjectInput, ObjectRoot, settle, stubOverlayBrowser } from './fixtures';

let mounted: App | undefined;
beforeEach(() => {
  stubOverlayBrowser();
});
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Shape = 'around the Root' | 'around the Input';

const field = (children: () => VNode[]): VNode =>
  h(
    FormField,
    { required: true },
    {
      label: () => h(Label, null, () => 'Fruit'),
      hint: () => h(Hint, null, () => 'Start typing'),
      default: children,
      error: () => h(FieldError, null, () => 'Pick a fruit'),
    },
  );

const list = (): VNode =>
  h(AutocompleteContent, null, () => [...fruits(), h(AutocompleteEmpty, null, () => 'No fruit found')]);

/** The Autocomplete with the FormField around the Root or around the Input; the input is named by the Label only. */
function shaped(shape: Shape, rootProps: Record<string, unknown> = {}, showInput = ref(true)): () => VNode {
  const input = (): VNode[] => (showInput.value ? [h(ObjectInput)] : []);
  return () =>
    shape === 'around the Root'
      ? field(() => [h(ObjectRoot, rootProps, () => [...input(), list()])])
      : h(ObjectRoot, rootProps, () => [field(input), list()]);
}

describe.each<Shape>(['around the Root', 'around the Input'])('Autocomplete with a FormField %s', (shape) => {
  it('is named by the Label, described by the hint, required and focused by a Label click', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(shaped(shape));
    const box = screen.getByRole('combobox', { name: 'Fruit', description: /Start typing/ });
    expect(document.querySelector('label')?.getAttribute('for')).toBe(box.id);
    expect(box.getAttribute('aria-required')).toBe('true');
    await user.click(screen.getByText('Fruit'));
    await settle();
    expect(document.activeElement).toBe(box);
    expect(warn).not.toHaveBeenCalled();
  });

  it('shows the error of the field after a blocked submit with no value', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const form = shaped(shape, { name: 'fruit', required: true });
    mountView(() =>
      h(
        'form',
        {
          onSubmit: (event: Event) => {
            event.preventDefault();
          },
        },
        [form(), h('button', { type: 'submit' }, 'Go')],
      ),
    );
    const box = screen.getByRole('combobox');
    expect(screen.queryByText('Pick a fruit')).toBeNull();
    await user.click(screen.getByText('Go'));
    await settle();
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Pick a fruit')).toBeTruthy();
  });
});

describe('Autocomplete with a FormField around the Input', () => {
  it('claims the field for an Input that mounts after the Root', async () => {
    const showInput = ref(false);
    mountView(shaped('around the Input', {}, showInput));
    expect(screen.queryByRole('combobox')).toBeNull();
    showInput.value = true;
    await nextTick();
    await settle();
    const box = screen.getByRole('combobox', { name: 'Fruit', description: /Start typing/ });
    expect(document.querySelector('label')?.getAttribute('for')).toBe(box.id);
  });

  it('server renders the input id equal to the Label for, and hydrates without a warning', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const App = defineComponent({ setup: () => shaped('around the Input') });
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(createSSRApp(App));
    const serverHtml = container.innerHTML;
    const inputId = container.querySelector('input[role="combobox"]')?.id;
    expect(inputId).toBeTruthy();
    expect(container.querySelector('label')?.getAttribute('for')).toBe(inputId);
    mounted = createSSRApp(App);
    mounted.mount(container);
    expect(container.innerHTML).toBe(serverHtml);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
