import { Link } from 'react-router-dom';
import { ROUTES } from '../constants/routes.js';
import { useLang } from '../context/LangContext';

export default function NotFound() {
  const { t } = useLang();
  return (
    <div className="container py-5 text-center">
      <h1 className="display-5">{t('nf.title')}</h1>
      <p className="text-muted">{t('nf.text')}</p>
      <Link to={ROUTES.home} className="btn btn-primary">{t('nf.home')}</Link>
    </div>
  );
}
