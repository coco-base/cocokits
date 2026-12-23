import { isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  DOCUMENT,
  DestroyRef,
  EnvironmentInjector,
  Injectable,
  Injector,
  PLATFORM_ID,
  TemplateRef,
  afterNextRender,
  computed,
  createComponent,
  effect,
  inject,
  makeEnvironmentProviders,
  provideEnvironmentInitializer,
  untracked,
  type ComponentRef,
  type EmbeddedViewRef,
  type EnvironmentProviders,
  type Type,
} from '@angular/core';
import {
  CCK_THEME,
  CckDirection,
  IdGenerator,
  injectComponentConfig,
  injectZoneBoundary,
} from '@cocokits/angular-core';
import {
  createToastLayer,
  createToastStore,
  toastAnatomy,
  toastDefaultHotkey,
  toastLabels,
  type ToastLayer,
  type ToastObject,
  type ToastStore,
  type ToastUpdateOptions,
} from '@cocokits/machines/toast';
import { CCK_TOAST_CONFIG, CckToastConfig } from './toast-config';
import {
  CCK_TOAST_CONTEXT,
  CCK_TOAST_ENTRY,
  CCK_TOAST_STACK,
  type CckToastEntry,
  type CckToastStack,
} from './toast-context';
import { CCK_TOAST_DATA, CckToastRef } from './toast-ref';
import { CckToastRoot } from './toast-root';
import type { CckToastOptions, CckToastUpdateOptions } from './toast-types';
import { CckToastViewport } from './toast-viewport';

/** What the service needs to draw one toast: its ref, its own content and where it sits in the change detection tree. */
interface Spec {
  readonly ref: CckToastRef;
  readonly content: Type<unknown> | TemplateRef<unknown> | null;
  readonly data: unknown;
  readonly options: CckToastOptions;
}

/** What is rendered for one toast. */
interface View {
  readonly root: ComponentRef<CckToastRoot>;
  readonly destroyContent: () => void;
}

/** The browser-only parts of a service. */
interface Runtime {
  readonly store: ToastStore;
  readonly layer: ToastLayer;
  readonly viewport: ComponentRef<CckToastViewport>;
  readonly stack: CckToastStack;
}

/**
 * Opens toasts from code: short messages that appear over the page, are read by screen readers and go away after a
 * time. The toasts of a service share one viewport and stack, newest first. At most `limit` are shown.
 *
 * `open` shows a message with an optional action, and `openFromComponent` and `openFromTemplate` show your own
 * content, built from the parts `cck-toast-icon`, `cck-toast-title`, `cck-toast-description`, `cckToastAction` and
 * `cckToastClose`.
 * Each call returns a `CckToastRef`. A toast never takes focus; the user reaches the viewport with the hotkey (F8).
 *
 * @remarks The toasts and two hidden live regions sit in the top layer: in the open modal dialog that holds focus, else
 * in `<body>`. So a toast works while a modal dialog is open. The live regions must exist before the first text, so
 * add `provideCckToast()` to the application providers; the service then starts with the app.
 *
 * Provide `CckToast` in the `providers` of a component to give that component its own stack and config; its toasts
 * close when the component is destroyed. On the server, `open()` shows nothing and returns a ref that is already dismissed.
 *
 * @example
 * // In the class of your component.
 * private readonly toast = inject(CckToast);
 *
 * const ref = this.toast.open('Message deleted', 'Undo', { type: 'success', actionAltText: 'Restore the message' });
 * ref.onAction().subscribe(() => this.restore());
 */
@Injectable({ providedIn: 'root' })
export class CckToast {
  private readonly injector = inject(Injector);
  private readonly environment = inject(EnvironmentInjector);
  private readonly appRef = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly ids = inject(IdGenerator);
  private readonly direction = inject(CckDirection);
  private readonly themeConfig = inject(CCK_THEME, { optional: true })?.themeConfig;
  private readonly zone = injectZoneBoundary();
  private readonly config = injectComponentConfig('toast', CCK_TOAST_CONFIG, Object.assign({}, new CckToastConfig()));
  private readonly refs = new Map<string, CckToastRef>();
  private readonly views = new Map<string, View>();
  private readonly specs = new Map<string, Spec>();
  private readonly runtime: Runtime | null;

  constructor() {
    this.runtime = this.browser ? this.zone.outside(() => this.start()) : null;
    const runtime = this.runtime;
    inject(DestroyRef).onDestroy(() => {
      if (!runtime) return;
      for (const ref of this.refs.values()) ref._dismissed();
      this.refs.clear();
      for (const view of this.views.values()) this.destroyView(view);
      this.views.clear();
      runtime.store.destroy();
      runtime.viewport.destroy();
      runtime.layer.destroy();
    });
  }

  /**
   * Shows a message in a toast.
   *
   * @typeParam D - The type of `data`.
   * @param message - The text of the toast: its description. An empty message leaves the description out.
   * @param action - The label of the action button. When not set, the toast has no action.
   * @param options - The options of this toast.
   * @returns The ref of the toast.
   * @example
   * this.toast.open('Profile saved', undefined, { title: 'Done', type: 'success', duration: 3000 });
   */
  open<D = unknown>(message: string, action?: string, options?: CckToastOptions<D>): CckToastRef {
    return this.show(null, { description: message, action }, options);
  }

  /**
   * Shows your own component in a toast. The component reads the data with `inject(CCK_TOAST_DATA)` and the ref with
   * `inject(CckToastRef)`. It builds its layout from the toast parts.
   *
   * @typeParam T - The type of the component.
   * @typeParam D - The type of `data`.
   * @param component - The component to show.
   * @param options - The options of this toast.
   * @returns The ref of the toast; `ref.instance` is the component.
   * @example
   * this.toast.openFromComponent(UploadToast, { data: file, duration: 0 });
   */
  openFromComponent<T, D = unknown>(component: Type<T>, options?: CckToastOptions<D>): CckToastRef<T> {
    return this.show(component, {}, options) as CckToastRef<T>;
  }

  /**
   * Shows your own template in a toast. The template gets the data as `let-` value and the ref as `let-toastRef="toastRef"`.
   *
   * @typeParam D - The type of `data`.
   * @param template - The template to show.
   * @param options - The options of this toast.
   * @returns The ref of the toast.
   * @example
   * this.toast.openFromTemplate(this.template(), { data: file });
   */
  openFromTemplate<D = unknown>(template: TemplateRef<unknown>, options?: CckToastOptions<D>): CckToastRef {
    return this.show(template, {}, options);
  }

  /**
   * Closes every toast of this service.
   * @example
   * this.toast.dismiss();
   */
  dismiss(): void {
    this.runtime?.store.close();
  }

  /**
   * Finds an open toast by its `id`.
   *
   * @param id - The `id` of the toast.
   * @returns The ref, or `undefined` when no open toast has this id.
   * @example
   * this.toast.getToastById('upload')?.update({ message: 'Uploading 2 of 3' });
   */
  getToastById(id: string): CckToastRef | undefined {
    return this.find(id)?.open ? this.refs.get(id) : undefined;
  }

  /** Makes the store, the layer and the viewport, so the live regions exist before the first toast. */
  private start(): Runtime {
    const config = this.config();
    const stack: CckToastStack = {
      labels: computed(() => ({ ...toastLabels, ...this.config().labels })),
      hotkey: computed(() => this.config().hotkey ?? toastDefaultHotkey),
      send: (id, event) => {
        store.send(id, event);
      },
    };
    const store = createToastStore({
      duration: config.duration,
      limit: config.limit,
      getElement: (id) => (this.views.get(id)?.root.location.nativeElement as HTMLElement | undefined) ?? null,
      getLayer: () => layer,
      afterRender: (run) => {
        afterNextRender(run, { injector: this.injector });
      },
    });
    const layer = createToastLayer({
      doc: this.document,
      modeCollections: this.themeConfig?.modeCollections,
      getDirection: () => this.direction.dir(),
    });
    const viewport = createComponent(CckToastViewport, {
      environmentInjector: this.environment,
      elementInjector: Injector.create({
        providers: [{ provide: CCK_TOAST_STACK, useValue: stack }],
        parent: this.injector,
      }),
    });
    this.appRef.attachView(viewport.hostView);
    const viewportElement = viewport.location.nativeElement as HTMLElement;
    layer.element.append(viewportElement);
    store.connectViewport(viewportElement, () => stack.hotkey());
    store.subscribe(() => {
      this.zone.inside(() => {
        this.sync(store, stack, viewportElement);
      });
    });
    effect(() => {
      const next = this.config();
      untracked(() => {
        store.configure({ duration: next.duration, limit: next.limit });
      });
    });
    return { store, layer, viewport, stack };
  }

  private show(
    content: Type<unknown> | TemplateRef<unknown> | null,
    text: { readonly description?: string; readonly action?: string | undefined },
    options: CckToastOptions = {},
  ): CckToastRef {
    const id = options.id ?? this.ids.getId(toastAnatomy.classes.root);
    const runtime = this.runtime;
    if (!runtime) {
      const finished = new CckToastRef(id, { dismiss: () => undefined, update: () => undefined });
      finished._dismissed();
      return finished;
    }
    const existing = this.refs.get(id);
    if (existing && this.find(id)?.open) {
      const { actionAltText, data, duration, icon, priority, title, type } = options;
      this.applyUpdate(existing, {
        message: text.description,
        action: text.action,
        actionAltText,
        data,
        duration,
        icon,
        priority,
        title,
        type,
      });
      return existing;
    }
    const ref: CckToastRef = new CckToastRef(id, {
      // The id may be open again for a newer ref while this toast leaves; an old ref must not touch that one.
      dismiss: () => {
        if (this.refs.get(id) === ref) runtime.store.close(id);
      },
      update: (update) => {
        if (this.refs.get(id) === ref) this.applyUpdate(ref, update);
      },
    });
    this.refs.set(id, ref);
    this.specs.set(id, { ref, content, data: options.data, options });
    runtime.store.add({
      id,
      title: options.title,
      description: text.description,
      icon: options.icon,
      type: options.type,
      duration: options.duration,
      priority: options.priority,
      actionProps: text.action === undefined ? undefined : { label: text.action, altText: options.actionAltText },
      data: options.data,
      onRemove: () => {
        this.zone.inside(() => {
          if (this.refs.get(id) === ref) this.refs.delete(id);
          ref._dismissed();
        });
      },
    });
    return ref;
  }

  private find(id: string): ToastObject | undefined {
    return this.runtime?.store.list().find((toast) => toast.id === id);
  }

  /** Maps `CckToastUpdateOptions` to the machine's update; a field you leave out stays. */
  private applyUpdate(ref: CckToastRef, options: CckToastUpdateOptions): void {
    const toast = this.find(ref.id);
    if (!toast?.open) return;
    const label = options.action ?? toast.actionProps?.label;
    const fields: ToastUpdateOptions = {
      title: options.title,
      description: options.message,
      icon: options.icon,
      type: options.type,
      duration: options.duration,
      priority: options.priority,
      data: options.data,
      actionProps:
        label !== undefined && (options.action !== undefined || options.actionAltText !== undefined)
          ? { label, altText: options.actionAltText ?? toast.actionProps?.altText }
          : undefined,
    };
    this.runtime?.store.update(ref.id, fields);
  }

  /** Makes the rendered toasts match the list of the store, newest first. */
  private sync(store: ToastStore, stack: CckToastStack, viewport: HTMLElement): void {
    const list = store.list();
    const present = new Set(list.map((toast) => toast.id));
    for (const [id, view] of this.views) {
      if (present.has(id)) continue;
      this.destroyView(view);
      this.views.delete(id);
    }
    let before: Node | null = null;
    for (let index = list.length - 1; index >= 0; index -= 1) {
      const toast = list[index];
      let view = this.views.get(toast.id);
      if (!view) {
        const spec = this.specs.get(toast.id);
        this.specs.delete(toast.id);
        if (!spec) continue;
        view = this.createView(toast, spec, stack);
        this.views.set(toast.id, view);
        afterNextRender(
          () => {
            this.zone.inside(() => {
              spec.ref._opened();
            });
          },
          { injector: this.injector },
        );
      }
      view.root.setInput('toast', toast);
      const host = view.root.location.nativeElement as HTMLElement;
      if (host.parentNode !== viewport || host.nextSibling !== before) viewport.insertBefore(host, before);
      before = host;
    }
  }

  private createView(toast: ToastObject, spec: Spec, stack: CckToastStack): View {
    const { ref, content, data } = spec;
    const { viewContainerRef } = spec.options;
    const outer = viewContainerRef?.injector ?? this.injector;
    const entry: CckToastEntry = { ref, custom: content !== null };
    const rootInjector = Injector.create({
      providers: [
        { provide: CCK_TOAST_STACK, useValue: stack },
        { provide: CCK_TOAST_ENTRY, useValue: entry },
      ],
      parent: outer,
    });
    const root = viewContainerRef
      ? viewContainerRef.createComponent(CckToastRoot, { injector: rootInjector })
      : createComponent(CckToastRoot, { environmentInjector: this.environment, elementInjector: rootInjector });
    if (!viewContainerRef) this.appRef.attachView(root.hostView);
    root.setInput('toast', toast);
    const rootElement = root.location.nativeElement as HTMLElement;
    if (!content) return { root, destroyContent: () => undefined };

    const providers = [
      { provide: CckToastRef, useValue: ref },
      { provide: CCK_TOAST_DATA, useValue: data },
      { provide: CCK_TOAST_CONTEXT, useValue: root.instance },
    ];
    if (content instanceof TemplateRef) {
      const injector = viewContainerRef
        ? Injector.create({ providers, parent: outer })
        : Injector.create({ providers });
      const context = { $implicit: data, toastRef: ref };
      const view: EmbeddedViewRef<unknown> = viewContainerRef
        ? viewContainerRef.createEmbeddedView(content, context, { injector })
        : content.createEmbeddedView(context, injector);
      if (!viewContainerRef) this.appRef.attachView(view);
      for (const node of view.rootNodes as Node[]) rootElement.append(node);
      return {
        root,
        destroyContent: () => {
          view.destroy();
        },
      };
    }
    const injector = Injector.create({ providers, parent: outer });
    const component: ComponentRef<unknown> = viewContainerRef
      ? viewContainerRef.createComponent(content, { injector })
      : createComponent(content, { environmentInjector: this.environment, elementInjector: injector });
    if (!viewContainerRef) this.appRef.attachView(component.hostView);
    ref.instance = component.instance;
    rootElement.append(component.location.nativeElement as Node);
    return {
      root,
      destroyContent: () => {
        component.destroy();
      },
    };
  }

  private destroyView(view: View): void {
    view.destroyContent();
    view.root.destroy();
  }
}

/**
 * Starts the `CckToast` service when the application starts, so its live regions exist before the first toast. Add it
 * to the application providers.
 *
 * @returns The providers.
 * @example
 * bootstrapApplication(App, { providers: [provideCckToast()] });
 */
export function provideCckToast(): EnvironmentProviders {
  return makeEnvironmentProviders([
    provideEnvironmentInitializer(() => {
      inject(CckToast);
    }),
  ]);
}
