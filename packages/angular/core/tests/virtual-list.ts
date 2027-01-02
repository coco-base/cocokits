import {
  ApplicationRef,
  Component,
  inject,
  InjectionToken,
  input,
  signal,
  viewChild,
  type ElementRef,
  type InputSignal,
  type Type,
  type WritableSignal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { resolveVirtualWindow, type VirtualItemElement, type VirtualWindow } from '@cocokits/cdk/virtual-scroll';
import { injectVirtualScroll, type InjectVirtualScrollOptions, type VirtualScrollBinding } from '../src/index';
import { must } from './queries';
import { indexOf, VIEWPORT } from './virtual-layout';

/** The fixed size, and the estimate of the measured list. */
export const ITEM = 20;
/** The size a row of the measured list really has. */
export const REAL = 30;

export interface Item {
  readonly name: string;
  readonly size: number;
}

export const itemsOf = (count: number, name = 'Item', size: number = ITEM): Item[] =>
  Array.from({ length: count }, (_, index) => ({ name: `${name} ${String(index)}`, size }));

const defaultItems = itemsOf(1000);

export interface ListProps {
  readonly items?: readonly Item[];
  readonly measured?: boolean;
  /** Renders the box with `display: none`. */
  readonly hidden?: boolean;
  /** Renders 40 px above the items. */
  readonly header?: boolean;
  readonly extra?: Partial<InjectVirtualScrollOptions> | undefined;
}

/** What the last list gave, the window of each render, and how often its template ran. */
export const seen: {
  binding: VirtualScrollBinding | undefined;
  options: InjectVirtualScrollOptions | undefined;
  windows: VirtualWindow[];
  reads: number;
} = { binding: undefined, options: undefined, windows: [], reads: 0 };

/** The props of the list under test. */
export const PROPS: InjectionToken<WritableSignal<ListProps>> = new InjectionToken<WritableSignal<ListProps>>(
  'The props of the list',
  {
    factory: () => signal<ListProps>({}),
  },
);

const rowsIn = (element: HTMLElement | undefined): VirtualItemElement[] =>
  Array.from(element?.querySelectorAll<HTMLElement>('.item') ?? []).map((row) => ({
    element: row,
    index: indexOf(row),
  }));

/** Calls the function for a box of any component. */
function injectList(
  getCount: () => number,
  box: () => HTMLElement | undefined,
  itemsElement: () => HTMLElement | undefined,
): () => VirtualWindow {
  const { measured, extra } = inject(PROPS)();
  const common = {
    getScrollElement: () => box() ?? null,
    getItemsElement: () => itemsElement() ?? null,
    getCount,
    overscan: 1,
    initialViewportSize: VIEWPORT,
  };
  const size = measured
    ? { estimatedItemSize: ITEM, getRenderedItems: () => rowsIn(itemsElement()) }
    : { itemSize: ITEM };
  const options = { ...common, ...size, ...extra } as InjectVirtualScrollOptions;
  const binding = injectVirtualScroll(options);
  seen.options = options;
  seen.binding = binding;
  return () => {
    const rendered = binding.renderedWindow();
    seen.reads += 1;
    // In development Angular runs a template twice, to check it.
    if (seen.windows.at(-1) !== rendered) seen.windows.push(rendered);
    return rendered;
  };
}

/** A row reads its item, as the rows of an app do: an index that is gone throws. */
@Component({
  selector: 'test-list',
  template: `
    @let rendered = read();
    <div #box class="box" [style.display]="hidden() ? 'none' : 'block'">
      @if (header()) {
        <div class="header"></div>
      }
      <div
        #itemsElement
        class="items"
        [style.paddingBlockStart]="rendered.spaceBefore + 'px'"
        [style.paddingBlockEnd]="rendered.spaceAfter + 'px'"
      >
        @for (index of rendered.indexes; track index) {
          <p class="item" [attr.data-index]="index" tabindex="-1">{{ items()[index].name }}</p>
        }
      </div>
    </div>
  `,
})
export class List {
  readonly items: InputSignal<readonly Item[]> = input.required<readonly Item[]>();
  readonly hidden: InputSignal<boolean> = input(false);
  readonly header: InputSignal<boolean> = input(false);
  private readonly box = viewChild<ElementRef<HTMLElement>>('box');
  private readonly itemsElement = viewChild<ElementRef<HTMLElement>>('itemsElement');
  protected readonly read: () => VirtualWindow = injectList(
    () => this.items().length,
    () => this.box()?.nativeElement,
    () => this.itemsElement()?.nativeElement,
  );
}

@Component({
  selector: 'test-rows',
  template: `
    @let rendered = read();
    <div [style.paddingBlockStart]="rendered.spaceBefore + 'px'"></div>
    @for (index of rendered.indexes; track index) {
      <p class="item" [attr.data-index]="index" tabindex="-1">{{ items()[index].name }}</p>
    }
    <div [style.paddingBlockStart]="rendered.spaceAfter + 'px'"></div>
  `,
})
class Rows {
  readonly items = input.required<readonly Item[]>();
  readonly box = input.required<HTMLElement>();
  readonly itemsElement = input.required<HTMLElement>();
  protected readonly read = injectList(
    () => this.items().length,
    () => this.box(),
    () => this.itemsElement(),
  );
}

@Component({
  imports: [List],
  template: `
    <test-list
      [items]="props().items ?? defaultItems"
      [hidden]="props().hidden ?? false"
      [header]="props().header ?? false"
    />
  `,
})
class Host {
  protected readonly props = inject(PROPS);
  protected readonly defaultItems = defaultItems;
}

/** The box belongs to the parent of the list. The space is two elements inside, as in a table. */
@Component({
  imports: [Rows],
  template: `
    <div #box class="box">
      <div #itemsElement class="items">
        <test-rows [items]="items" [box]="box" [itemsElement]="itemsElement" />
      </div>
    </div>
  `,
})
export class ParentBox {
  protected readonly items: readonly Item[] = defaultItems;
}

export interface Rendered {
  readonly container: HTMLElement;
  readonly rerender: (props: ListProps) => Promise<void>;
  readonly unmount: () => void;
}

export async function render(props: ListProps = {}, component: Type<unknown> = Host): Promise<Rendered> {
  const current = TestBed.inject(PROPS);
  current.set(props);
  const fixture = TestBed.createComponent(component);
  const container = fixture.nativeElement as HTMLElement;
  await fixture.whenStable();
  return {
    container,
    rerender: async (next) => {
      // An option can change or come later.
      Object.assign(must(seen.options), next.extra);
      current.set(next);
      await fixture.whenStable();
    },
    unmount: () => {
      fixture.destroy();
    },
  };
}

/** Destroys every list and forgets what it gave. */
export function cleanup(): void {
  TestBed.resetTestingModule();
  Object.assign(seen, { binding: undefined, options: undefined, windows: [], reads: 0 });
}

/** Waits until Angular rendered every change. */
export const whenStable = (): Promise<void> => TestBed.inject(ApplicationRef).whenStable();

export const find = (container: HTMLElement, selector: string): HTMLElement =>
  must(container.querySelector<HTMLElement>(selector));

export const rowAt = (container: HTMLElement, index: number): HTMLElement =>
  find(container, `.item[data-index="${String(index)}"]`);

export const indexesIn = (container: HTMLElement): number[] =>
  Array.from(container.querySelectorAll('.item')).map(indexOf);

/** The length of the scroll content: the written space and the rows. */
export const lengthOf = (container: HTMLElement): number => find(container, '.items').offsetHeight;

/** The window of the cdk for the fixed size. */
export const windowAt = (scrollOffset: number, count = 1000): VirtualWindow =>
  resolveVirtualWindow({ count, getItemSize: () => ITEM, scrollOffset, viewportSize: VIEWPORT, overscan: 1 });

/** Waits until the work of an animation frame is done. */
export async function nextFrame(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });
  await whenStable();
}

/** Scrolls as a user does. */
export async function userScroll(box: HTMLElement, top: number): Promise<void> {
  box.scrollTop = top;
  box.dispatchEvent(new Event('scroll'));
  await nextFrame();
}
