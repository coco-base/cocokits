import { h, ref, type Ref, type VNode } from 'vue';
import { vi } from 'vitest';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { FileUploadDropzone, FileUploadRoot, FileUploadTrigger } from '../index';

/** Runs the next task of the fake timers, where the cdk reports a reset. The test must use fake timers. */
export const nextTask = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(0);
};

/** Runs the next animation frame of the fake timers. The test must use fake timers. */
export const nextFrame = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(16);
};

/** The root of the control. */
export const rootOf = (container: Element = document.body): HTMLElement => {
  const element = container.querySelector<HTMLElement>('.cck-file-upload');
  if (!element) throw new Error('No File upload rendered.');
  return element;
};

/** The native file input. */
export const inputOf = (container: Element = document.body): HTMLInputElement => {
  const element = container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!element) throw new Error('No file input rendered.');
  return element;
};

/** The names of a list of files. */
export const namesOf = (list: FileList | readonly File[] | null | undefined): string[] =>
  [...(list ?? [])].map((file) => file.name);

/** A named root with a trigger; `props` go on the root. */
export function upload(props: Record<string, unknown> = {}, content?: () => VNode[]): VNode {
  return h(
    FileUploadRoot,
    { 'aria-label': 'Files', ...props },
    { default: content ?? (() => [h(FileUploadTrigger, null, () => 'Choose')]) },
  );
}

/** A named root with a dropzone that holds a trigger and a child. */
export function zoneUpload(props: Record<string, unknown> = {}): VNode {
  return upload(props, () => [
    h(FileUploadDropzone, { 'data-testid': 'zone' }, () => [
      h('span', { class: 'child' }, 'Drop here'),
      h(FileUploadTrigger, null, () => 'Choose'),
    ]),
  ]);
}

/** A `v-model` parent that accepts every change. */
export function bound(initial: File[] = []): { files: Ref<File[]>; props: () => Record<string, unknown> } {
  const files = ref(initial);
  return {
    files,
    props: () => ({
      modelValue: files.value,
      'onUpdate:modelValue': (next: File[]) => {
        files.value = next;
      },
    }),
  };
}

/** A field with a label, a hint and an upload; `fieldProps` go on the FormField. */
export function field(fieldProps: Record<string, unknown> = {}, uploadProps: Record<string, unknown> = {}): VNode {
  return h(
    FormField,
    { id: 'f', 'data-testid': 'field', ...fieldProps },
    {
      label: () => h(Label, null, () => 'Photos'),
      default: () => h(FileUploadRoot, uploadProps, () => h(FileUploadTrigger, null, () => 'Choose')),
      hint: () => h(Hint, null, () => 'Up to 5 files.'),
    },
  );
}
