import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  contentChild,
  destroyPlatform,
  ElementRef,
  input,
  provideZonelessChangeDetection,
  viewChild,
  type ApplicationRef,
  type InputSignal,
  type Signal,
  type Type,
} from '@angular/core';
import { bootstrapApplication, provideClientHydration } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { CckLoadingView, injectAsyncData, injectLoadingAnnouncer, type AsyncDataBinding } from '../src/index';

/** What a probe takes. */
export type ProbeInput = string | undefined | PromiseLike<string | undefined>;

/** What a list takes. */
export type ListInput = readonly string[] | PromiseLike<readonly string[]>;

/** What one render of a probe shows. */
export interface Render {
  readonly data: string | undefined;
  readonly loading: boolean;
  readonly error: unknown;
}

/** A Promise and the functions that settle it. */
export interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: Error) => void;
}

/** Creates a pending Promise that the test settles. */
export function deferred<T>(): Deferred<T> {
  let settle!: Omit<Deferred<T>, 'promise'>;
  const promise = new Promise<T>((resolve, reject) => {
    settle = { resolve, reject };
  });
  return { promise, ...settle };
}

/** Every render of every probe, by the key of the probe. */
export const renders: Map<string, Render[]> = new Map<string, Render[]>();

/** The renders of one probe. */
export function rendersOf(key: string): Render[] {
  const own = renders.get(key) ?? [];
  renders.set(key, own);
  return own;
}

/** Shows the binding as text and notes each of its renders. */
@Component({ selector: 'async-probe', template: `<p [id]="key()">{{ show() }}</p>` })
export class AsyncProbe {
  readonly key: InputSignal<string> = input('probe');
  /** Required, so the test also proves that the binding does not read the input too early. */
  readonly input: InputSignal<ProbeInput> = input.required<ProbeInput>();
  readonly loading: InputSignal<boolean> = input(false);
  readonly autoLoading: InputSignal<boolean> = input(true);
  /** Changes only to render again. */
  readonly version: InputSignal<number> = input(0);
  readonly binding: AsyncDataBinding<string | undefined> = injectAsyncData<string | undefined>({
    getInput: () => this.input(),
    getLoading: () => this.loading(),
    getAutoLoading: () => this.autoLoading(),
  });

  protected show(): string {
    this.version();
    const render = { data: this.binding.data(), loading: this.binding.loading(), error: this.binding.error() };
    rendersOf(this.key()).push(render);
    return textOf(render);
  }
}

/** The text a probe shows for a render. */
export function textOf({ data, loading, error }: Render): string {
  return `data: ${String(data)}, loading: ${String(loading)}, error: ${String(error)}`;
}

/** A list with a loading view, built as the components of the library build theirs. */
@Component({
  selector: 'loading-list',
  imports: [NgTemplateOutlet],
  template: `
    @for (item of data.data() ?? []; track item) {
      <div class="item">{{ item }}</div>
    }
    @let view = loadingView();
    @if (data.loading() && !view?._isEmpty()) {
      <div class="loading-view">
        @if (view) {
          <ng-container [ngTemplateOutlet]="view._template" />
        } @else {
          <span class="loading-indicator" aria-hidden="true"></span>
          <span class="loading-text">Loading…</span>
        }
      </div>
    }
  `,
})
export class LoadingList {
  readonly items: InputSignal<ListInput> = input<ListInput>([]);
  readonly loading: InputSignal<boolean> = input(false);
  protected readonly loadingView: Signal<CckLoadingView | undefined> = contentChild(CckLoadingView, {
    descendants: false,
  });
  protected readonly data: AsyncDataBinding<readonly string[]> = injectAsyncData({
    getInput: () => this.items(),
    getLoading: () => this.loading(),
  });
}

/** What the announcer of a {@link LoadingField} read; empty while nothing of it ran. */
export const reads: string[] = [];

/** A labelled input that loads all the time. */
@Component({
  selector: 'loading-field',
  template: `
    <label for="city">City</label>
    <input #city id="city" aria-busy="true" [attr.aria-describedby]="described() ? 'city-loading' : null" />
  `,
})
export class LoadingField {
  private readonly city = viewChild.required<ElementRef<HTMLElement>>('city');
  protected readonly described: Signal<boolean> = injectLoadingAnnouncer({
    getElement: () => {
      reads.push('element');
      return this.city().nativeElement;
    },
    getLoading: () => {
      reads.push('loading');
      return true;
    },
    descriptionId: 'city-loading',
    getDescription: () => {
      reads.push('description');
      return 'Loading…';
    },
    getAnnouncement: (name) => `${name}: loading`,
  });
}

/** How often `then` of {@link Root.pending} was called: once for each tracker that follows it. */
export const follows = { count: 0 };

/** The app that both the server and the browser render. */
@Component({
  selector: 'app-root',
  imports: [AsyncProbe, CckLoadingView, LoadingField, LoadingList],
  template: `
    <async-probe key="value" input="Berlin" />
    <async-probe key="value-manual" input="Berlin" [loading]="true" />
    <async-probe key="none" [input]="undefined" />
    <async-probe key="none-manual" [input]="undefined" [loading]="true" />
    <async-probe key="pending" [input]="pending" />
    <async-probe key="pending-off" [input]="pending" [autoLoading]="false" />
    <async-probe key="pending-off-manual" [input]="pending" [autoLoading]="false" [loading]="true" />
    <async-probe key="settled" [input]="settled" />
    <async-probe key="settled-off" [input]="settled" [autoLoading]="false" />
    <loading-field />
    <loading-list class="default" [loading]="true" />
    <loading-list class="own" [loading]="true">
      <ng-template cckLoadingView><b>Wait for the cities</b></ng-template>
    </loading-list>
    <loading-list class="empty" [loading]="true"><ng-template cckLoadingView /></loading-list>
  `,
})
export class Root {
  protected readonly pending: PromiseLike<string> = {
    then: () => {
      follows.count += 1;
      return new Promise<never>(() => undefined);
    },
  };
  protected readonly settled: Promise<string> = Promise.resolve('Paris');
}

/** What each probe of {@link Root} shows on the server and in the first render in the browser. */
export const FIRST_RENDERS: readonly (Render & { readonly key: string })[] = [
  { key: 'value', data: 'Berlin', loading: false, error: undefined },
  { key: 'value-manual', data: 'Berlin', loading: true, error: undefined },
  { key: 'none', data: undefined, loading: false, error: undefined },
  { key: 'none-manual', data: undefined, loading: true, error: undefined },
  { key: 'pending', data: undefined, loading: true, error: undefined },
  { key: 'pending-off', data: undefined, loading: false, error: undefined },
  { key: 'pending-off-manual', data: undefined, loading: true, error: undefined },
  { key: 'settled', data: undefined, loading: true, error: undefined },
  { key: 'settled-off', data: undefined, loading: false, error: undefined },
];

/** Renders on the server; the dev-mode renderer needs `ngDevMode` off and the DOM globals restored. */
export async function renderOnServer(app: Type<unknown> = Root): Promise<string> {
  destroyPlatform();
  const flags = globalThis as { ngDevMode?: unknown };
  const devMode = flags.ngDevMode;
  const globalsBefore = Object.getOwnPropertyDescriptors(globalThis);
  flags.ngDevMode = false;
  try {
    const html = await renderApplication(
      (context) =>
        bootstrapApplication(
          app,
          { providers: [provideZonelessChangeDetection(), provideClientHydration(), provideServerRendering()] },
          context,
        ),
      { document: '<html><head></head><body><app-root></app-root></body></html>' },
    );
    return /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';
  } finally {
    flags.ngDevMode = devMode;
    for (const [name, before] of Object.entries(globalsBefore)) {
      if (Object.getOwnPropertyDescriptor(globalThis, name)?.value !== before.value) {
        Object.defineProperty(globalThis, name, before);
      }
    }
  }
}

/** Starts {@link Root} in the browser over the current document; `hydrate` reuses the server markup. */
export function bootstrapOnClient(hydrate: boolean): Promise<ApplicationRef> {
  destroyPlatform();
  return bootstrapApplication(Root, {
    providers: [provideZonelessChangeDetection(), ...(hydrate ? [provideClientHydration()] : [])],
  });
}
