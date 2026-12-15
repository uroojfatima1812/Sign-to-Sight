import { useEffect, useState } from 'react';
import { useLang } from '../context/LangContext';

// Thin bar shown while the device has no internet. Lectures opened before stay readable.
export default function OfflineBanner() {
  const { t } = useLang();
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  if (!offline) return null;
  return <div className="offline-bar no-print" role="status">{t('offline.bar')}</div>;
}
