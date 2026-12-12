import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/Layout';
import { GAMES } from './config';
import GameHub from './pages/GameHub';
import { Loading } from './components/ui';
import { ErrorBoundary, RouteErrorScreen } from './components/ErrorBoundary';
import Home from './pages/Home';

const About = lazy(() => import('./pages/About'));
const ResponsibleGambling = lazy(() => import('./pages/ResponsibleGambling'));
const Glossary = lazy(() => import('./pages/Glossary'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Basics = lazy(() => import('./pages/Basics'));
const Bankroll = lazy(() => import('./pages/Bankroll'));
const Progress = lazy(() => import('./pages/Progress'));
const Campaign = lazy(() => import('./pages/Campaign'));
const CampaignWorld = lazy(() => import('./pages/CampaignWorld'));
const CampaignLevel = lazy(() => import('./pages/CampaignLevel'));
const Explorer = lazy(() => import('./pages/Explorer'));
const Certificate = lazy(() => import('./pages/Certificate'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Placement = lazy(() => import('./pages/Placement'));
const Practice = lazy(() => import('./pages/Practice'));
// Dev only (redesign style tile): the import sits in a dead branch in production builds, so it's dropped.
const Styleguide = import.meta.env.DEV ? lazy(() => import('./pages/dev/Styleguide')) : null;

const s = (el: ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

export const routes = [
  {
    element: <Layout />,
    // Errors in the layout itself: full-screen error page.
    errorElement: <RouteErrorScreen />,
    children: [
      {
        // Errors in a page: shown inside the layout, so the header and footer stay.
        errorElement: <RouteErrorScreen />,
        children: [
          { path: '/', element: <Home /> },
          { path: '/campaign', element: s(<Campaign />) },
          { path: '/campaign/:world', element: s(<CampaignWorld />) },
          { path: '/campaign/:world/:levelId', element: s(<CampaignLevel />) },
          { path: '/basics', element: s(<Basics />) },
          ...GAMES.flatMap((g) => [
            { path: `/${g.id}`, element: <GameHub game={g.id} key={g.id} /> },
            { path: `/${g.id}/:tab`, element: <GameHub game={g.id} key={g.id} /> },
          ]),
          { path: '/explorer', element: s(<Explorer />) },
          { path: '/certificate', element: s(<Certificate />) },
          { path: '/certificate/advanced', element: s(<Certificate kind="advanced" />) },
          { path: '/bankroll', element: s(<Bankroll />) },
          { path: '/progress', element: s(<Progress />) },
          { path: '/glossary', element: s(<Glossary />) },
          { path: '/responsible-gambling', element: s(<ResponsibleGambling />) },
          { path: '/about', element: s(<About />) },
          { path: '/privacy', element: s(<Privacy />) },
          { path: '/placement', element: s(<Placement />) },
          { path: '/practice', element: s(<Practice />) },
          { path: '*', element: s(<NotFound />) },
        ],
      },
    ],
  },
  ...(Styleguide ? [{ path: '/styleguide/*', element: s(<Styleguide />) }] : []),
];

// Strip the trailing slash: React Router expects '/odds-lab', Vite gives '/odds-lab/'.
const basename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';
const router = createBrowserRouter(routes, { basename });

export default function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}
