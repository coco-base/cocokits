import { acceptTokens, acceptsFile } from './file-accept';
import type { FileDropzoneOptions, FileDropzoneTarget } from './file-upload.types';

/** The `dragover` events a dropzone already answered: the zones around it leave the drop effect alone. */
const answered = new WeakSet<Event>();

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
 * Makes an element a dropzone: it follows a drag that carries files, reports `dragging` and `rejected`, and
 * hands the dropped files to `onDrop`. A move over a child is no leave; the drag also ends when it enters an
 * element outside the zone, or ends or drops anywhere in the document. For a drag that carries files it
 * prevents the default of every `dragover`, and of a `drop` that is not prevented yet, enabled or not, so the
 * browser never opens the file; a disabled or read-only zone answers with drop effect `none`, reports no drag
 * and adds nothing. Of nested dropzones only the nearest one sets the drop effect and takes the files. A
 * `drop` whose default was already prevented (by a consumer handler or a nearer dropzone) adds nothing and is
 * not prevented again. A drag without files (text, a link) is ignored. Call it after mount: it touches the
 * element and, during a drag, its document.
 *
 * @param element - The dropzone element.
 * @param options - Readers of the current state and the two callbacks.
 * @returns `destroy`, which removes every listener.
 */
export function createFileDropzone(element: FileDropzoneTarget, options: FileDropzoneOptions): { destroy(): void } {
  // One entry per `dragenter` that had no `dragleave` yet; the same node may stand twice.
  let entered: (EventTarget | null)[] = [];
  let certainReject = false;
  let reported = { dragging: false, rejected: false };
  let watched: Document | null = null;
  const inactive = (): boolean => options.isDisabled() || options.isReadOnly();

  const report = (): void => {
    const dragging = entered.length > 0 && !inactive();
    const rejected = dragging && certainReject;
    if (reported.dragging === dragging && reported.rejected === rejected) return;
    reported = { dragging, rejected };
    options.onDragChange(reported);
  };

  // The leave of a removed child never comes, and a source outside the zone ends its drag elsewhere:
  // during a drag the document tells when it is over.
  const watch = (next: Document | null): void => {
    if (watched === next) return;
    for (const [type, listener] of documentListeners) {
      watched?.removeEventListener(type, listener, true);
      next?.addEventListener(type, listener, true);
    }
    watched = next;
  };
  const reset = (): void => {
    entered = [];
    watch(null);
    report();
  };
  const onOutside = (event: Event): void => {
    if (!event.composedPath().includes(element as EventTarget)) reset();
  };
  const documentListeners: readonly (readonly [string, (event: Event) => void])[] = [
    ['dragenter', onOutside],
    ['dragend', reset],
    ['drop', reset],
  ];

  const onEnter = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag)) return;
    entered.push(drag.target);
    certainReject = isCertainReject(options.getAccept(), drag);
    watch((drag.target as Partial<Node> | null)?.ownerDocument ?? null);
    report();
  };
  const onOver = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag)) return;
    drag.preventDefault();
    if (drag.dataTransfer && !answered.has(drag)) drag.dataTransfer.dropEffect = inactive() ? 'none' : 'copy';
    answered.add(drag);
    report();
  };
  const onLeave = (event: Event): void => {
    if (!carriesFiles(event as DragEvent) || entered.length === 0) return;
    // A target that was never entered takes the newest entry with it.
    entered.splice(entered.lastIndexOf(event.target), 1);
    entered = entered.filter((node) => (node as Partial<Node> | null)?.isConnected !== false);
    if (entered.length === 0) reset();
  };
  const onDrop = (event: Event): void => {
    const drag = event as DragEvent;
    if (!carriesFiles(drag)) return;
    // Also true under a nearer dropzone, which prevented it itself.
    // A second call would look like a consumer's veto to a framework that wraps the event.
    const taken = drag.defaultPrevented;
    if (!taken) drag.preventDefault();
    reset();
    if (!taken && !inactive()) options.onDrop([...(drag.dataTransfer?.files ?? [])], drag);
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
      watch(null);
    },
  };
}
