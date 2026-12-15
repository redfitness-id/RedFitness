import { Suspense } from 'react';
import ReactDOM from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
//
import App from './App';
import RouteSeo from './seo/route-seo';

// ----------------------------------------------------------------------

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

root.render(
  <HelmetProvider>
    <RouterProvider router={router} />
  </HelmetProvider>
);
