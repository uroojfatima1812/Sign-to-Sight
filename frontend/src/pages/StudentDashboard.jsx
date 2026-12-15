import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getSummary } from '../services/studentService.js';
import { errMsg, isCanceled } from '../utils/errors.js';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { ROUTES } from '../constants/routes.js';
import Alert from '../components/Alert';
import Spinner from '../components/Spinner';
import LectureCard from '../components/LectureCard';
import EmptyState from '../components/EmptyState';

// Student home: what is new, where I stopped, my notes, and shortcuts
export default function StudentDashboard() {
  const { user } = useAuth();
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getSummary(controller.signal).then(setData).catch((e) => { if (!isCanceled(e)) setError(errMsg(e)); });
    return () => controller.abort();
  }, []);

  if (error) return <div className="container py-4"><Alert>{error}</Alert></div>;
  if (!data) return <Spinner />;
  const { totals, continueReading, latest } = data;
  const cards = [[t('sd.available'), totals.available], [t('sd.unread'), totals.unread], [t('sd.notes'), totals.notes]];
  const seen = new Set(continueReading.map((l) => l._id));
  const newest = latest.filter((l) => !seen.has(l._id));

  return (
    <div className="container py-4">
      <h1 className="h3 mb-3">{t('sd.hello', { name: user.name })}</h1>

      <div className="row g-3 mb-4">
        {cards.map(([label, num]) => (
          <div className="col-12 col-md-4" key={label}>
            <div className="stat"><div className="stat-num">{num}</div><div className="stat-label">{label}</div></div>
          </div>
        ))}
      </div>

      {continueReading.length > 0 && (
        <section className="mb-4" aria-labelledby="sd-continue">
          <h2 className="h5" id="sd-continue">{t('sd.continue')}</h2>
          <div className="row g-3">
            {continueReading.map((l) => <div className="col-md-6 col-lg-4" key={l._id}><LectureCard lecture={l} showOwner /></div>)}
          </div>
        </section>
      )}

      <section className="mb-4" aria-labelledby="sd-latest">
        <div className="d-flex justify-content-between align-items-center">
          <h2 className="h5" id="sd-latest">{t('sd.latest')}</h2>
          <Link to={ROUTES.shared} className="small">{t('sd.viewAll')}</Link>
        </div>
        {newest.length === 0 ? <EmptyState>{t('shared.empty')}</EmptyState> : (
          <div className="row g-3">
            {newest.map((l) => <div className="col-md-6 col-lg-4" key={l._id}><LectureCard lecture={l} showOwner /></div>)}
          </div>
        )}
      </section>

    </div>
  );
}
