import { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, redirectDocument, RouterProvider } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
//
import App from './App';
import RouteSeo from './seo/route-seo';
import { isEditorialPath, loadEditorialCatalog, requiresEditorialCatalog } from './content/articles/runtime-catalog';

// ----------------------------------------------------------------------

window.addEventListener('vite:preloadError', event => {
  const { payload } = event as Event & { payload?: Error };
  if (!/failed to fetch dynamically imported module|error loading dynamically imported module|importing a module script failed/i.test(payload?.message ?? '')) return;
  // If storage is unavailable, a reload could repeat indefinitely.
  try {
    const key = 'rf-chunk-reload';
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch {
    return;
  }
  window.location.reload();
});

async function render() {
  const pathname = window.location.pathname;
  // Leave the complete server article in place if its client catalog is unavailable.
  if (isEditorialPath(pathname) && requiresEditorialCatalog(pathname) && !await loadEditorialCatalog()) return;

  const router = createBrowserRouter([
    {
      path: '*',
      loader({ request }) {
        const url = new URL(request.url);
        if (!requiresEditorialCatalog(url.pathname)) return null;
        return loadEditorialCatalog().then(ready => {
          // A document navigation can serve the published HTML without client data.
          return !ready && isEditorialPath(url.pathname)
            ? redirectDocument(url.pathname + url.search + url.hash) : null;
        });
      },
      element: (
        <>
          <RouteSeo />
          <Suspense>
            <App />
          </Suspense>
        </>
      ),
    },
  ]);

  ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  );

  // Commercial pages can render while their related-guide data loads.
  void loadEditorialCatalog();
}

void render();
