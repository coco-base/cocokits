import { createApp, createSSRApp, type App, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { expect, vi } from 'vitest';

let apps: App[] = [];
/** What Vue or the code printed as an error or a warning. */
let printed = vi.fn();

/** Starts to collect errors and warnings. Call it in `beforeEach`. */
export function watchConsole(): void {
  printed = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(printed);
  vi.spyOn(console, 'warn').mockImplementation(printed);
}

/** Unmounts every app, clears the page and fails when something was printed. Call it in `afterEach`. */
export function cleanUp(): void {
  for (const app of apps) app.unmount();
  apps = [];
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(printed).not.toHaveBeenCalled();
}

/** Mounts the component in the page. `cleanUp` unmounts it when the test did not. */
export function mountApp(root: Component): { readonly app: App; readonly container: HTMLElement } {
  const container = document.body.appendChild(document.createElement('div'));
  const app = createApp(root);
  apps.push(app);
  app.mount(container);
  return { app, container };
}

/** Puts the server markup of the component in the page. `hydrate` then mounts an app on it. */
export async function renderOnServer(
  root: Component,
): Promise<{ readonly container: HTMLElement; readonly hydrate: () => void }> {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = await renderToString(createSSRApp(root));
  return {
    container,
    hydrate: () => {
      const app = createSSRApp(root);
      apps.push(app);
      app.mount(container);
    },
  };
}

/** Waits until every Promise reaction and every render that it leads to is done. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** A Promise that the test settles. */
export interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason: unknown) => void;
}

/** Makes a Promise that the test settles. */
export function defer<T = string>(): Deferred<T> {
  let resolve: Deferred<T>['resolve'] = () => undefined;
  let reject: Deferred<T>['reject'] = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}
