import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { Layout } from './components/Layout';
import { GAMES } from './config';
import GameHub, { Loading } from './pages/GameHub';
import Home from './pages/Home';

const About = lazy(() => import('./pages/About'));
const ResponsibleGambling = lazy(() => import('./pages/ResponsibleGambling'));
const Glossary = lazy(() => import('./pages/Glossary'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Placeholder = lazy(() => import('./pages/Placeholder'));

const s = (el: ReactNode) => <Suspense fallback={<Loading />}>{el}</Suspense>;

export const routes = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/campaign', element: s(<Placeholder title="Campaign" />) },
      { path: '/campaign/:world', element: s(<Placeholder title="Campaign" />) },
      { path: '/campaign/:world/:levelId', element: s(<Placeholder title="Campaign" />) },
      { path: '/basics', element: s(<Placeholder title="Probability Basics" />) },
      ...GAMES.flatMap((g) => [
        { path: `/${g.id}`, element: <GameHub game={g.id} key={g.id} /> },
        { path: `/${g.id}/:tab`, element: <GameHub game={g.id} key={g.id} /> },
      ]),
      { path: '/explorer', element: s(<Placeholder title="Probability Explorer" />) },
      { path: '/bankroll', element: s(<Placeholder title="What to expect" />) },
      { path: '/progress', element: s(<Placeholder title="Progress" />) },
      { path: '/glossary', element: s(<Glossary />) },
      { path: '/responsible-gambling', element: s(<ResponsibleGambling />) },
      { path: '/about', element: s(<About />) },
      { path: '*', element: s(<NotFound />) },
    ],
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return <RouterProvider router={router} />;
}
