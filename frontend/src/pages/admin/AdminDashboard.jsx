import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getStats } from '../../services/adminService.js';
import { errMsg } from '../../utils/errors.js';
import { fmtDate } from '../../utils/format.js';
import { ROUTES } from '../../constants/routes.js';
import { useLang } from '../../context/LangContext';
import RoleBadge from '../../components/RoleBadge';
import Alert from '../../components/Alert';
import Spinner from '../../components/Spinner';

export default function AdminDashboard() {
  const { t, lang } = useLang();
  const [s, setS] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { getStats().then(setS).catch((e) => setError(errMsg(e))); }, []);

  if (error) return <Alert>{error}</Alert>;
  if (!s) return <Spinner />;
  const max = Math.max(1, ...s.perDay.map((d) => d.count));
  const cards = [
    [t('admin.stat.users'), s.users, t('admin.stat.usersSub', { s: s.roles.student || 0, t: s.roles.teacher || 0, a: s.roles.admin || 0 })],
    [t('dash.stat.lectures'), s.lectures, t('admin.stat.lecturesSub', { c: s.captions, g: s.signs })],
    [t('dash.stat.words'), s.words, t('admin.stat.wordsSub')],
    [t('admin.stat.feedback'), s.openFeedback, t('admin.stat.blocked', { n: s.blocked })],
  ];

  return (
    <>
      <h1 className="h3 mb-3">{t('admin.nav.overview')} <RoleBadge role="admin" /></h1>
      <div className="row g-3 mb-4">
        {cards.map(([label, num, sub]) => (
          <div className="col-6 col-xl-3" key={label}>
            <div className="stat"><div className="stat-num">{num}</div><div className="stat-label">{label}</div><div className="stat-sub">{sub}</div></div>
          </div>
        ))}
      </div>

      <div className="row g-3">
        <div className="col-xl-6">
          <div className="panel h-100">
            <h2 className="h6">{t('admin.chart')}</h2>
            <div className="bars" role="img" aria-label={t('admin.chartAria')}>
              {s.perDay.map((d) => (
                <div className="bar-col" key={d.date}>
                  <div className="bar-val">{d.count}</div>
                  <div className="bar" style={{ height: `${(d.count / max) * 100}%` }} />
                  <div className="bar-label">{new Date(d.date).toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : [], { weekday: 'short' })}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="col-xl-6">
          <div className="panel h-100">
            <div className="d-flex justify-content-between"><h2 className="h6">{t('admin.newest')}</h2><Link to={ROUTES.admin.users} className="small">{t('admin.manageUsers')}</Link></div>
            <ul className="list-unstyled mb-0">
              {s.recentUsers.map((u) => (
                <li key={u._id} className="d-flex justify-content-between border-bottom py-2">
                  <span>{u.name} <span className="text-muted small">{u.email}</span></span>
                  <RoleBadge role={u.role} size="sm" />
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="col-12">
          <div className="panel">
            <div className="d-flex justify-content-between"><h2 className="h6">{t('admin.recent')}</h2><Link to={ROUTES.admin.logs} className="small">{t('admin.viewAll')}</Link></div>
            <div className="table-responsive">
              <table className="table table-sm mb-0">
                <tbody>
                  {s.recentLogs.map((l) => (
                    <tr key={l._id}><td className="text-nowrap text-muted">{fmtDate(l.createdAt)}</td><td>{l.userName}</td><td><code>{l.action}</code></td><td className="text-muted">{l.details}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
