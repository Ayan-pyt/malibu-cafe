import React, { Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import MenuPage from './pages/MenuPage';
import './styles.css';

const AdminPage = lazy(() => import('./pages/AdminPage'));
const isAdmin = window.location.pathname.replace(/\/+$/, '').startsWith('/admin');

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isAdmin ? <Suspense fallback={null}><AdminPage /></Suspense> : <MenuPage />}
  </React.StrictMode>,
);
