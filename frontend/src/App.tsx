import { createBrowserRouter, Outlet, RouterProvider } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { RequireAuth } from './components/layout/RequireAuth';
import { AboutPage } from './pages/AboutPage';
import { AuthPage } from './pages/AuthPage';
import { BuildEditorPage } from './pages/BuildEditorPage';
import { BuildPage } from './pages/BuildPage';
import { CatalogPage } from './pages/CatalogPage';
import { FavoritesPage } from './pages/FavoritesPage';
import { GamePage } from './pages/GamePage';
import { NotFoundPage } from './pages/NotFoundPage';

export const routes = [
  {
    element: <Layout />,
    children: [
      { path: '/', element: <CatalogPage /> },
      { path: '/games/:slug', element: <GamePage /> },
      { path: '/builds/:id', element: <BuildPage /> },
      {
        element: (
          <RequireAuth>
            <Outlet />
          </RequireAuth>
        ),
        children: [
          { path: '/builds/new', element: <BuildEditorPage mode="create" /> },
          { path: '/builds/:id/edit', element: <BuildEditorPage mode="edit" /> },
          { path: '/builds/:id/fork', element: <BuildEditorPage mode="fork" /> },
          { path: '/favorites', element: <FavoritesPage /> },
        ],
      },
      { path: '/login', element: <AuthPage mode="login" /> },
      { path: '/register', element: <AuthPage mode="register" /> },
      { path: '/about', element: <AboutPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

const router = createBrowserRouter(routes, { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' });

export function App() {
  return <RouterProvider router={router} />;
}
