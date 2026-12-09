/**
 * What a test installs so a file input can hold a list of files in jsdom: jsdom has no `DataTransfer`, and its
 * `files` setter takes a real `FileList` only.
 */
export interface FileInputStub {
  /** Puts the browser's `files` setter and `DataTransfer` back. */
  restore(): void;
}

/**
 * Puts a `DataTransfer` with `items.add` and `files` on the global object and gives every file input a `files`
 * property that keeps any list. The component code has no guard: `writeInputFiles` is the same call as in a browser.
 * It restores both in `restore()`.
 *
 * @returns The handle with `restore`.
 */
export function installFileInputStub(): FileInputStub {
  const target = globalThis as { DataTransfer?: unknown };
  const originalTransfer = target.DataTransfer;
  const proto = HTMLInputElement.prototype;
  const original = Object.getOwnPropertyDescriptor(proto, 'files');
  const held = new WeakMap<HTMLInputElement, FileList | null>();
  class FakeDataTransfer {
    private readonly list: File[] = [];
    readonly items = { add: (file: File): void => void this.list.push(file) };
    get files(): FileList {
      return this.list as unknown as FileList;
    }
  }
  target.DataTransfer = FakeDataTransfer;
  Object.defineProperty(proto, 'files', {
    configurable: true,
    get(this: HTMLInputElement): FileList | null {
      return held.has(this) ? (held.get(this) ?? null) : (original?.get?.call(this) as FileList | null);
    },
    set(this: HTMLInputElement, list: FileList | null) {
      held.set(this, list);
    },
  });
  return {
    restore: () => {
      target.DataTransfer = originalTransfer;
      if (original) Object.defineProperty(proto, 'files', original);
    },
  };
}
