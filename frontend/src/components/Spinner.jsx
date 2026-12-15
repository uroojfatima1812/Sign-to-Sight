import { useLang } from '../context/LangContext';

export default function Spinner() {
  const { t } = useLang();
  return <div className="text-center py-5"><div className="spinner-border text-primary" role="status"><span className="visually-hidden">{t('common.loading')}</span></div></div>;
}
