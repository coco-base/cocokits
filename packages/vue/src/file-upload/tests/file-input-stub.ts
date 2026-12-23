/** The value, or a failed test when it is missing. */
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Expected the element to exist.');
  return value;
}

/** A list of files as a `FileList` reads: indexed, with a length and `item`. */
export function fileList(files: readonly File[] = []): FileList {
  return Object.assign([...files], { item: (index: number) => files[index] ?? null });
}

type PropertyMap = PropertyDescriptorMap & { files?: PropertyDescriptor };

/**
 * Makes jsdom take a file input the way a browser does. jsdom has no `DataTransfer` and its `files` setter takes a real
 * `FileList` only, so this puts a `DataTransfer` with `items.add` and `files` on the test window and gives every file
 * input a `files` property that keeps any list. A form reset empties the inputs, as the browser does. It also makes
 * the `files` property that `userEvent.upload` defines on an input writable, so `userEvent.upload` runs on top of it.
 *
 * @returns `restore`, which puts everything back.
 */
export function installFileInputStub(): { restore(): void } {
  const target = globalThis as { DataTransfer?: unknown };
  const originalTransfer = target.DataTransfer;
  class FakeDataTransfer {
    private readonly list: File[] = [];
    readonly items = { add: (file: File): void => void this.list.push(file) };
    get files(): FileList {
      return fileList(this.list);
    }
  }
  target.DataTransfer = FakeDataTransfer;

  const held = new WeakMap<HTMLInputElement, FileList>();
  const original = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
  Object.defineProperty(HTMLInputElement.prototype, 'files', {
    configurable: true,
    get(this: HTMLInputElement): FileList | null {
      return held.get(this) ?? (original?.get?.call(this) as FileList | null);
    },
    set(this: HTMLInputElement, list: FileList | null) {
      held.set(this, list ?? fileList());
    },
  });

  // `userEvent.upload` defines a get-only `files` on the input; keep it settable.
  const originalDefine = Object.defineProperties;
  Object.defineProperties = ((object: object, properties: PropertyMap) => {
    if (object instanceof HTMLInputElement && properties.files?.get) {
      const initial = properties.files.get.call(object) as FileList;
      let current = initial;
      return originalDefine(object, {
        ...properties,
        files: {
          configurable: true,
          get: () => current,
          set: (list: FileList | null) => void (current = list ?? fileList()),
        },
      });
    }
    return originalDefine(object, properties);
  }) as typeof Object.defineProperties;

  // The browser empties the file inputs of a form when it resets it.
  const resetDescriptor = Object.getOwnPropertyDescriptor(HTMLFormElement.prototype, 'reset');
  const originalReset = resetDescriptor?.value as (this: HTMLFormElement) => void;
  HTMLFormElement.prototype.reset = function (this: HTMLFormElement): void {
    originalReset.call(this);
    // `elements` also holds the inputs outside the form that name it with `form="id"`.
    for (const input of this.elements) {
      if (input instanceof HTMLInputElement && input.type === 'file') input.files = fileList();
    }
  };

  return {
    restore: () => {
      HTMLFormElement.prototype.reset = originalReset;
      Object.defineProperties = originalDefine;
      if (original) Object.defineProperty(HTMLInputElement.prototype, 'files', original);
      target.DataTransfer = originalTransfer;
    },
  };
}

/** A file of the given size in bytes and type. */
export function makeFile(name: string, type = 'text/plain', size = 3): File {
  const file = new File(['x'.repeat(Math.min(size, 16))], name, { type });
  if (size > 16) Object.defineProperty(file, 'size', { value: size });
  return file;
}
