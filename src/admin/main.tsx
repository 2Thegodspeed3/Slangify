import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from '../components/ErrorBoundary.tsx';
import { AuthProvider } from '../services/authContext.tsx';
import { AdminApp } from './AdminApp.tsx';
import '../index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <AuthProvider>
      <AdminApp />
    </AuthProvider>
  </ErrorBoundary>
);
