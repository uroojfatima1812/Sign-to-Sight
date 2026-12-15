import { NavLink, Outlet } from 'react-router-dom';
import Icon from '../../components/Icon';
import RoleBadge from '../../components/RoleBadge';
import { useLang } from '../../context/LangContext';
import { ROUTES } from '../../constants/routes.js';

const links = [
  [ROUTES.admin.root, 'admin.nav.overview', 'grid', true],
  [ROUTES.admin.users, 'admin.nav.users', 'users'],
  [ROUTES.admin.lectures, 'admin.nav.lectures', 'book'],
  [ROUTES.admin.signs, 'admin.nav.signs', 'hand'],
  [ROUTES.admin.feedback, 'admin.nav.feedback', 'message'],
  [ROUTES.admin.logs, 'admin.nav.logs', 'activity'],
];

export default function AdminLayout() {
  const { t } = useLang();
  return (
    <div className="container-fluid admin-shell">
      <div className="row g-0">
        <aside className="col-lg-2 admin-side">
          <div className="admin-title">{t('admin.title')}</div>
          <div className="mb-3"><RoleBadge role="admin" /></div>
          <nav className="nav flex-lg-column gap-1">
            {links.map(([to, key, icon, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
                <Icon name={icon} size={18} /> {t(key)}
              </NavLink>
            ))}
          </nav>
        </aside>
        <section className="col-lg-10 py-4 px-3 px-lg-4"><Outlet /></section>
      </div>
    </div>
  );
}
