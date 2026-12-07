/** A file input of the test: it keeps any list in `files` and records every write. */
export interface FakeFileInput {
  files: FileList | null;
  readonly writes: (readonly File[])[];
}

/**
 * Puts a `DataTransfer` with `items.add` and `files` on the global object (node has none) and returns a maker of
 * file inputs plus `restore`. The inputs keep any list, as a real input does, and record every write.
 */
export function installFileInputStub(): { createInput(): FakeFileInput; restore(): void } {
  const target = globalThis as { DataTransfer?: unknown };
  const original = target.DataTransfer;
  class FakeDataTransfer {
    private readonly list: File[] = [];
    readonly items = { add: (file: File): void => void this.list.push(file) };
    get files(): FileList {
      return this.list as unknown as FileList;
    }
  }
  target.DataTransfer = FakeDataTransfer;
  return {
    createInput: () => {
      let held: FileList | null = null;
      const writes: (readonly File[])[] = [];
      return {
        get files() {
          return held;
        },
        set files(list: FileList | null) {
          held = list;
          writes.push([...(list ?? [])]);
        },
        writes,
      };
    },
    restore: () => {
      target.DataTransfer = original;
    },
  };
}
