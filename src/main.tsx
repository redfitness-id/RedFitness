import { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
//
import App from './App';
import RouteSeo from './seo/route-seo';
import { articles } from './content/articles/index.mjs';
import { authors } from './content/articles/authors.mjs';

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

const root = ReactDOM.createRoot(document.getElementById('root') as HTMLElement);

const router = createBrowserRouter([
  {
    path: '*',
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

async function render() {
  if (import.meta.env.VITE_EDITORIAL_RUNTIME_PUBLISHING === 'true') {
    try {
      const response = await fetch('/api/editorial?path=catalog', { signal: AbortSignal.timeout(4000) });
      if (!response.ok) throw new Error('Public catalog unavailable');
      const catalog = await response.json();
      articles.splice(0, articles.length, ...catalog.articles);
      for (const id of Object.keys(authors)) delete authors[id];
      Object.assign(authors, catalog.authors);
    } catch {
      // Keep the server-rendered editorial document when the catalog cannot hydrate.
      if (/^\/(articles|authors)(\/|$)/i.test(window.location.pathname)) return;
    }
  }
  root.render(
    <HelmetProvider>
      <RouterProvider router={router} />
    </HelmetProvider>
  );
}

void render();
