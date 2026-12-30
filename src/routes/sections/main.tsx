import { lazy, Suspense } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
// layouts
import MainLayout from 'src/layouts/main';
import CompactLayout from 'src/layouts/compact';
import AdminLayout from 'src/layouts/admin';
import SimpleLayout from 'src/layouts/simple';
import { paths } from 'src/routes/paths';
import { getCampaignSearch } from 'src/routes/campaign-search';
// components
import { SplashScreen } from 'src/components/loading-screen';
import ProgressBar from 'src/components/progress-bar';
import { AdminAuthProvider } from 'src/contexts/admin-auth-context';

// ----------------------------------------------------------------------

export const HomePage = lazy(() => import('src/pages/home'));
const Page500 = lazy(() => import('src/pages/500'));
const Page403 = lazy(() => import('src/pages/403'));
const Page404 = lazy(() => import('src/pages/404'));
const AboutPage = lazy(() => import('src/pages/about-us'));
const ContactPage = lazy(() => import('src/pages/contact-us'));
const ClasessPage = lazy(() => import('src/pages/classes'));
const CareerPage = lazy(() => import('src/pages/career'));
const TimetablePage = lazy(() => import('src/pages/timetable'));
const ArticlesPage = lazy(() => import('src/pages/articles'));
const AuthorPage = lazy(() => import('src/pages/author'));
const ArticlePage = lazy(() => import('src/pages/article'));
const ClubsPage = lazy(() => import('src/pages/clubs'));
const ClubPage = lazy(() => import('src/pages/club'));
const HighlightsPage = lazy(() => import('src/pages/highlight'));
const ComingSoonPage = lazy(() => import('src/pages/coming-soon'));
const MaintenancePage = lazy(() => import('src/pages/maintenance'));
const PilatesPerformerPage = lazy(() => import('src/pages/pilates-performer'));
const RedSeitaiPage = lazy(() => import('src/pages/red-seitai'));

// Admin pages
const AdminLoginPage = lazy(() => import('src/pages/admin/login'));
const AdminDashboardPage = lazy(() => import('src/pages/admin/index'));
const AdminClubsPage = lazy(() => import('src/pages/admin/clubs'));
const AdminClassesPage = lazy(() => import('src/pages/admin/classes'));
const AdminSchedulesPage = lazy(() => import('src/pages/admin/schedules'));
const AdminBannersPage = lazy(() => import('src/pages/admin/banners'));
const AdminArticleEditorPage = lazy(() => import('src/pages/admin/article-editor'));
const AdminArticlesPage = lazy(() => import('src/pages/admin/articles'));
const AdminAuthorsPage = lazy(() => import('src/pages/admin/authors'));
const AdminContentPage = lazy(() => import('src/pages/admin/content'));
const AdminRegistrationsPage = lazy(() => import('src/pages/admin/registrations'));

// ----------------------------------------------------------------------

function LegacyPublicRedirect({ pathname }: { pathname: string }) {
  const { search } = useLocation();

  return <Navigate to={{ pathname, search: getCampaignSearch(search) }} replace />;
}

function LegacyHighlightsRedirect() {
  const { search, hash } = useLocation();
  return <Navigate to={{ pathname: paths.highlight, search, hash }} replace />;
}

export const mainRoutes = [
  {
    element: (
      <MainLayout>
        <Suspense fallback={<><ProgressBar /><SplashScreen /></>}>
          <Outlet />
        </Suspense>
      </MainLayout>
    ),
    children: [
      { path: 'membership', element: <AboutPage /> },
      { path: 'classes', element: <ClasessPage /> },
      { path: 'personal-training', element: <ContactPage /> },
      { path: paths.highlight, element: <HighlightsPage /> },
      { path: 'career', element: <CareerPage /> },
      { path: 'timetable', element: <TimetablePage /> },
      { path: 'articles', element: <ArticlesPage /> },
      { path: 'articles/:rubric/:id/:slug', element: <ArticlePage /> },
      { path: 'authors/:slug', element: <AuthorPage /> },
      { path: 'clubs', element: <ClubsPage /> },
      { path: 'clubs/:slug', element: <ClubPage /> },
      { path: 'pilates-performer', element: <PilatesPerformerPage /> },
      { path: 'red-seitai', element: <RedSeitaiPage /> },
    ],
  },
  ...[paths.dashboard.root, '/join', ...Object.values(paths.join)].map((path) => ({
    path,
    element: <LegacyPublicRedirect pathname={paths.about} />,
  })),
  { path: '/highligth', element: <LegacyHighlightsRedirect /> },
  { path: paths.login, element: <LegacyPublicRedirect pathname="/" /> },
  {
    element: (
      <CompactLayout>
        <Suspense fallback={<><ProgressBar /><SplashScreen /></>}>
          <Outlet />
        </Suspense>
      </CompactLayout>
    ),
    children: [
      { path: 'coming-soon', element: <ComingSoonPage /> },
      { path: 'maintenance', element: <MaintenancePage /> },
      { path: '500', element: <Page500 /> },
      { path: '404', element: <Page404 /> },
      { path: '403', element: <Page403 /> },
      { path: '*', element: <Page404 /> },
    ],
  },
  // ─── Admin section ────────────────────────────────────────────────────────
  {
    path: 'rf-admin',
    element: (
      <AdminAuthProvider>
        <Suspense fallback={<><ProgressBar /><SplashScreen /></>}>
          <Outlet />
        </Suspense>
      </AdminAuthProvider>
    ),
    children: [
      { index: true, element: <Navigate to="/rf-admin/login" replace /> },
      { path: 'login', element: <AdminLoginPage /> },
      {
        element: <AdminLayout />,
        children: [
          { path: 'dashboard', element: <AdminDashboardPage /> },
          { path: 'clubs', element: <AdminClubsPage /> },
          { path: 'classes', element: <AdminClassesPage /> },
          { path: 'schedules', element: <AdminSchedulesPage /> },
          { path: 'banners', element: <AdminBannersPage /> },
          { path: 'articles', element: <AdminArticlesPage /> },
          { path: 'articles/new', element: <AdminArticleEditorPage /> },
          { path: 'articles/:id/edit', element: <AdminArticleEditorPage /> },
          { path: 'authors', element: <AdminAuthorsPage /> },
          { path: 'content', element: <AdminContentPage /> },
          { path: 'registrations', element: <AdminRegistrationsPage /> },
        ],
      },
    ],
  },
];
