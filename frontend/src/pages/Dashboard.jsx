import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { ROUTES } from '../constants/routes.js';
import RoleBadge from '../components/RoleBadge';

// Stage 1 home: the signed-in person and what their role is for. Later stages add lectures here.
export default function Dashboard() {
  const { user } = useAuth();
  const { t } = useLang();
  return (
    <div className="container py-4">
      <h1 className="h3 mb-2">{t('dash.hello', { name: user.name.split(' ')[0] })} <RoleBadge role={user.role} /></h1>
      <p className="text-muted">{t(`role.${user.role}.desc`)}</p>
      <Link to={ROUTES.profile} className="btn btn-outline-primary">{t('profile.title')}</Link>
    </div>
  );
}
