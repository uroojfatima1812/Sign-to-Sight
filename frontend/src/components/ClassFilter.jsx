import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { listJoinedCourses, listCourses } from '../services/courseService.js';
import { CAN_RECORD } from '../constants/roles.js';

// "All classes / Class A / ..." filter for lecture lists. Hidden when the person has no classes.
export default function ClassFilter({ value, onChange }) {
  const { t } = useLang();
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  useEffect(() => {
    const load = CAN_RECORD(user.role) ? listCourses({ limit: 50, sortBy: 'name', order: 'asc' }).then((r) => r.items) : listJoinedCourses();
    load.then(setClasses).catch(() => {});
  }, [user.role]);
  if (!classes.length) return null;
  return (
    <select className="form-select" style={{ maxWidth: 220 }} value={value} onChange={(e) => onChange(e.target.value)} aria-label={t('class.field')}>
      <option value="">{t('class.all')}</option>
      {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
    </select>
  );
}
