import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import AccessDenied from './AccessDenied';

// Authentication + role-based authorization guard for pages.
// `feature` is an i18n key naming the page, used in the "access restricted" message.
export default function ProtectedRoute({ roles, feature, children }) {
  const { user, loading } = useAuth();
  const { t } = useLang();
  const location = useLocation();
  if (loading) return <div className="text-center py-5"><div className="spinner-border" role="status"><span className="visually-hidden">{t('common.loading')}</span></div></div>;
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (roles && !roles.includes(user.role)) return <AccessDenied roles={roles} feature={feature} />;
  return children;
}
