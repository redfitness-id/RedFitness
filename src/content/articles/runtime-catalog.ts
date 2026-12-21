import { articles } from './index.mjs';
import { authors } from './authors.mjs';

const runtimeEnabled = import.meta.env.VITE_EDITORIAL_RUNTIME_PUBLISHING === 'true';
let ready = !runtimeEnabled;
let pending: Promise<boolean> | undefined;
const listeners = new Set<() => void>();

export function isEditorialPath(pathname: string) {
  return /^\/(articles|authors)(\/|$)/i.test(pathname);
}

export function requiresEditorialCatalog(pathname: string) {
  return runtimeEnabled && (isEditorialPath(pathname) || /^\/rf-admin\/articles(\/|$)/i.test(pathname));
}

export function subscribeToCatalog(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const catalogReady = () => ready;

export function loadEditorialCatalog(): Promise<boolean> {
  if (ready) return Promise.resolve(true);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch('/api/editorial?path=catalog', { signal: AbortSignal.timeout(4000) });
        if (!response.ok) return false;
        const catalog = await response.json();
        articles.splice(0, articles.length, ...catalog.articles);
        for (const id of Object.keys(authors)) delete authors[id];
        Object.assign(authors, catalog.authors);
        ready = true;
        listeners.forEach(listener => listener());
        return true;
      } catch {
        return false;
      } finally {
        pending = undefined;
      }
    })();
  }
  return pending;
}
