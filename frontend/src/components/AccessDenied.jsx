import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import RoleBadge from './RoleBadge';
import Icon from './Icon';
import { homeFor } from '../constants/roles.js';

// Shown instead of a silent redirect when a logged-in user opens a page their role cannot use
export default function AccessDenied({ roles = [], feature }) {
  const { user } = useAuth();
  const { t } = useLang();
  return (
    <div className="container py-5" style={{ maxWidth: 720 }}>
      <div className="panel text-center py-5 access-denied" role="alert">
        <div className="lock-icon"><Icon name="shield" size={34} /></div>
        <h1 className="h3 mt-3">{feature ? t(feature) : t('denied.title')}</h1>
        <p className="text-muted mb-1">{t('denied.onlyFor')}</p>
        <div className="d-flex justify-content-center gap-2 flex-wrap mb-3">
          {roles.map((r) => <RoleBadge key={r} role={r} />)}
        </div>
        <p className="mb-4">
          {t('denied.youAre')} <RoleBadge role={user?.role} />
        </p>
        <div className="d-flex justify-content-center gap-2 flex-wrap">
          <Link to={homeFor(user?.role)} className="btn btn-primary">{t('denied.back')}</Link>
          <Link to="/shared" className="btn btn-outline-secondary">{t('nav.shared')}</Link>
        </div>
      </div>
    </div>
  );
}
