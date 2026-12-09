import { acceptTokens, acceptsFile } from './file-accept';
import type { FileDropzoneOptions, FileDropzoneTarget } from './file-upload.types';

const carriesFiles = (event: DragEvent): boolean => event.dataTransfer?.types.includes('Files') === true;

/**
 * Whether it is certain that no dragged file fits `accept`: `accept` is set, every token is a MIME token (none
 * starts with a dot, because a name is not known during a drag), every dragged file has a type, and none of them
 * matches. Anything uncertain returns `false`: the drop is checked again anyway.
 */
function isCertainReject(accept: string | undefined, event: DragEvent): boolean {
  const tokens = acceptTokens(accept);
  if (tokens.length === 0 || tokens.some((token) => token.startsWith('.'))) return false;
  const types = [...(event.dataTransfer?.items ?? [])].filter((item) => item.kind === 'file').map((item) => item.type);
  return types.length > 0 && types.every((type) => type !== '' && !acceptsFile(tokens, '', type));
}

/**
 * Makes an element a dropzone: it follows a drag that carries files with an enter and leave counter (a move
 * over a child is no leave), reports `dragging` and `rejected`, and hands the dropped files to `onDrop`. For a
 * drag that carries files it prevents the default of every `dragover` and `drop`, enabled or not, so the browser
 * never opens the file; a disabled or read-only zone answers with drop effect `none`, sets nothing and adds
 * nothing. A drag without files (text, a link) is ignored. Call it after mount: it touches the element only.
 *
 * @param element - The dropzone element.
 * @param options - Readers of the current state and the two callbacks.
 * @returns `destroy`, which removes the listeners.
 */
export function createFileDropzone(element: FileDropzoneTarget, options: FileDropzoneOptions): { destroy(): void } {
  let depth = 0;
  let dragging = false;
  let rejected = false;
  const inactive = (): boolean => options.isDisabled() || options.isReadOnly();

  const report = (nextDragging: boolean, nextRejected: boolean): void => {
    if (dragging === nextDragging && rejected === nextRejected) return;
    dragging = nextDragging;
    rejected = nextRejected;
    options.onDragChange({ dragging, rejected });
  };
  const reset = (): void => {
    depth = 0;
    report(false, false);
  };

  const onEnter = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag) || inactive()) return;
    depth += 1;
    report(true, isCertainReject(options.getAccept(), drag));
  };
  const onOver = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag)) return;
    drag.preventDefault();
    if (drag.dataTransfer) drag.dataTransfer.dropEffect = inactive() ? 'none' : 'copy';
  };
  const onLeave = (event: Event): void => {
    if (!carriesFiles(event as DragEvent) || depth === 0) return;
    depth -= 1;
    if (depth === 0) reset();
  };
  const onDrop = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag)) return;
    drag.preventDefault();
    reset();
    if (!inactive()) options.onDrop([...(drag.dataTransfer?.files ?? [])], drag);
  };

  const listeners: readonly (readonly [string, (event: Event) => void])[] = [
    ['dragenter', onEnter],
    ['dragover', onOver],
    ['dragleave', onLeave],
    ['dragend', reset],
    ['drop', onDrop],
  ];
  for (const [type, listener] of listeners) element.addEventListener(type, listener);
  return {
    destroy: () => {
      for (const [type, listener] of listeners) element.removeEventListener(type, listener);
    },
  };
}
