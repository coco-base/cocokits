import { fireEvent } from '@testing-library/react';
import type { ReactElement } from 'react';
import { Button } from '../../button';
import { FileUpload, type FileUploadRootProps } from '../index';

/** A file of `size` bytes (the content is a string of that length). */
export function file(name: string, size = 3, type = ''): File {
  return new File(['x'.repeat(size)], name, { type });
}

/** The native file input of the document. */
export function fileInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>('.cck-file-upload__input');
  if (input === null) throw new Error('No file input rendered.');
  return input;
}

/** The root element. */
export function rootElement(): HTMLElement {
  const root = document.querySelector<HTMLElement>('.cck-file-upload');
  if (root === null) throw new Error('No file upload root rendered.');
  return root;
}

/** The files of the native input. */
export const inputFiles = (): File[] => [...(fileInput().files ?? [])];

/**
 * A pick in the dialog: the input gets the list and reports `change`. (`userEvent.upload` sets a read-only `files`
 * getter, which a write of the component would meet, so the pick sets a writable property as `fireEvent` does.)
 */
export function pick(files: readonly File[], input: HTMLInputElement = fileInput()): void {
  fireEvent.change(input, { target: { files } });
}

/** A root with a Button trigger. */
export function Basic(props: Partial<FileUploadRootProps> = {}): ReactElement {
  return (
    <FileUpload.Root aria-label="Attachments" {...props}>
      <FileUpload.Trigger render={<Button>Choose</Button>} />
    </FileUpload.Root>
  );
}

/** Waits one task. */
export const nextTask = (): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
