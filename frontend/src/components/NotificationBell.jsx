import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { listNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead } from '../services/notificationService.js';
import { fmtDate } from '../utils/format.js';
import { ROUTES } from '../constants/routes.js';
import { useLang } from '../context/LangContext';

const targetOf = (n) => (n.type.startsWith('lecture_shared') && n.lecture ? ROUTES.lecture(n.lecture) : n.type === 'class_joined' ? ROUTES.classes : ROUTES.questions);

// Bell with an unread badge. The count is refreshed every minute while the tab is visible.
export default function NotificationBell() {
  const { t } = useLang();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);
  const box = useRef(null);

  const refreshCount = useCallback(() => { if (!document.hidden) getUnreadCount().then(setUnread).catch(() => {}); }, []);
  useEffect(() => {
    refreshCount();
    const id = setInterval(refreshCount, 60000);
    document.addEventListener('visibilitychange', refreshCount);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', refreshCount); };
  }, [refreshCount]);

  useEffect(() => {
    if (!open) return undefined;
    listNotifications({ limit: 8 }).then((r) => { setItems(r.items); setUnread(r.unread); }).catch(() => setItems([]));
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.read) { setUnread((c) => Math.max(0, c - 1)); markNotificationRead(n._id).catch(() => {}); }
    navigate(targetOf(n));
  };
  const readAll = async () => { await markAllNotificationsRead().catch(() => {}); setUnread(0); setItems((list) => (list || []).map((n) => ({ ...n, read: true }))); };

  return (
    <div className="notif" ref={box}>
      <button type="button" className="btn btn-sm btn-outline-secondary notif-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={unread ? t('notif.bellUnread', { n: unread }) : t('notif.bell')}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
        {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-menu" role="dialog" aria-label={t('notif.title')}>
          <div className="d-flex justify-content-between align-items-center px-3 py-2 border-bottom">
            <strong>{t('notif.title')}</strong>
            {unread > 0 && <button type="button" className="btn btn-link btn-sm p-0" onClick={readAll}>{t('notif.readAll')}</button>}
          </div>
          {!items ? <div className="p-3 text-muted small">{t('common.loading')}</div> : items.length === 0 ? <div className="p-3 text-muted small">{t('notif.empty')}</div> : (
            <ul className="list-unstyled m-0">
              {items.map((n) => (
                <li key={n._id}>
                  <button type="button" className={`notif-item ${n.read ? '' : 'unread'}`} onClick={() => openItem(n)}>
                    <span dir="auto">{t(`notif.${n.type}`, n.data)}</span>
                    <small className="text-muted d-block">{fmtDate(n.createdAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
