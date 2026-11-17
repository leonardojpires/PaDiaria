import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { AdminDashboardPage } from './AdminDashboardPage';

export function AdminDashboardRoute() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <div className="page-loading" role="status">A preparar o painel…</div>;
  if (!user) return <Navigate to="/entrar" replace />;
  if (user.role === 'customer') return <Navigate to="/conta" replace />;

  return <AdminDashboardPage staffName={user.name} isAdmin={user.role === 'admin'} />;
}
