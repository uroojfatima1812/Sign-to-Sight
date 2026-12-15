import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { CAN_RECORD } from '../constants/roles.js';
import { ROUTES } from '../constants/routes.js';
import LangSwitch from './LangSwitch';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';
import RoleBadge from './RoleBadge';

import logoMark from '../assets/icons/logo-mark.svg';

const Mark = () => <img src={logoMark} width="30" height="30" alt="" />;

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const close = () => setOpen(false);
  // What each role sees in the menu
  const role = user?.role;
  const links = !user ? [] : [
    ...(CAN_RECORD(role) ? [[ROUTES.live, 'nav.live'], [ROUTES.video, 'nav.video']] : []),
    [ROUTES.dashboard, role === 'student' ? 'nav.home' : 'nav.dashboard'],
    [ROUTES.shared, role === 'student' ? 'nav.recorded' : 'nav.shared'],
    [ROUTES.classes, 'nav.classes'],
    [ROUTES.questions, 'nav.questions'],
    ...(role === 'student' ? [[ROUTES.notes, 'nav.notes']] : []),
    ...(role !== 'admin' ? [[ROUTES.feedback, 'nav.feedback']] : []),
    ...(role === 'admin' ? [[ROUTES.admin.root, 'nav.admin']] : []),
  ];
  const cls = ({ isActive }) => 'nav-link' + (isActive ? ' active' : '');

  return (
    <nav className="navbar navbar-expand-lg sts-nav">
      <div className="container">
        <Link className="navbar-brand sts-brand" to={ROUTES.home} onClick={close}><Mark /> Sound-to-Sight</Link>
        <button className="navbar-toggler" type="button" aria-label={t('nav.toggle')} onClick={() => setOpen(!open)}>
          <span className="navbar-toggler-icon" />
        </button>
        <div className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav me-auto gap-lg-1" onClick={close}>
            {links.map(([to, key]) => <li className="nav-item" key={to}><NavLink className={cls} to={to}>{t(key)}</NavLink></li>)}
          </ul>
          <div className="d-flex flex-wrap align-items-center gap-2 mt-2 mt-lg-0">
            <LangSwitch />
            <ThemeToggle />
            {user && <NotificationBell />}
            <div className="d-flex align-items-center gap-2" onClick={close}>
              {user ? (
                <>
                  <Link to={ROUTES.profile} className="nav-user">{user.name}</Link>
                  <RoleBadge role={user.role} />
                  <button className="btn btn-sm btn-outline-secondary" onClick={() => { logout(); navigate(ROUTES.home); }}>{t('nav.logout')}</button>
                </>
              ) : (
                <>
                  <Link to={ROUTES.login} className="btn btn-sm btn-outline-secondary">{t('nav.login')}</Link>
                  <Link to={ROUTES.register} className="btn btn-sm btn-primary">{t('nav.register')}</Link>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
