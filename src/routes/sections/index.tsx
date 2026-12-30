import { Suspense } from 'react';
import { useRoutes } from 'react-router-dom';
import MainLayout from 'src/layouts/main';
import ProgressBar from 'src/components/progress-bar';
import { mainRoutes, HomePage } from './main';

export default function Router() {
  return useRoutes([
    {
      path: '/',
      element: (
        <Suspense fallback={<ProgressBar />}>
          <MainLayout>
            <HomePage />
          </MainLayout>
        </Suspense>
      ),
    },
    ...mainRoutes,
  ]);
}
