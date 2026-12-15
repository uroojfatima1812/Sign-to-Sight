import { useCallback, useEffect, useRef, useState } from 'react';
import usePagedQuery from '../../hooks/usePagedQuery.js';
import { listSigns, createSign, updateSign, upsertSign, deleteSign, listMissingWords, dismissMissingWord } from '../../services/adminService.js';
import { apiAssetUrl } from '../../services/api.js';
import { errMsg } from '../../utils/errors.js';
import { useLang } from '../../context/LangContext';
import SearchInput from '../../components/SearchInput';
import SortSelect from '../../components/SortSelect';
import Alert from '../../components/Alert';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import Spinner from '../../components/Spinner';

const MAX_BYTES = 600 * 1024;
const blank = { word: '', aliases: '', category: 'General', image: '' };
const readFile = (file) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
// "thank_you.png" -> "thank you", "A.png" -> "a"
const wordFromName = (name) => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim().toLowerCase();

const SORTS = [
  { value: 'word:asc', labelKey: 'sort.wordAsc' },
  { value: 'word:desc', labelKey: 'sort.wordDesc' },
  { value: 'createdAt:desc', labelKey: 'sort.newest' },
  { value: 'createdAt:asc', labelKey: 'sort.oldest' },
];

export default function AdminSigns() {
  const { t } = useLang();
  const list = usePagedQuery(listSigns, { defaultSortBy: 'word', defaultOrder: 'asc', limit: 12 });
  const [missing, setMissing] = useState([]);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [form, setForm] = useState(null);
  const [formErr, setFormErr] = useState('');
  const [bulk, setBulk] = useState(null); // { done, total, failed:[] }
  const bulkRef = useRef(null);

  const loadMissing = useCallback(() => { listMissingWords().then((d) => setMissing(Array.isArray(d) ? d : [])).catch(() => {}); }, []);
  useEffect(() => { loadMissing(); }, [loadMissing]);
  const load = () => { list.reload(); loadMissing(); };

  const pickFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return setFormErr(t('as.errImageType'));
    if (file.size > MAX_BYTES) return setFormErr(t('as.errImageSize'));
    setFormErr('');
    const image = await readFile(file);
    setForm((f) => ({ ...f, image, changed: true }));
  };

  const save = async (e) => {
    e.preventDefault();
    setFormErr('');
    if (!form.word.trim()) return setFormErr(t('as.errWord'));
    if (!form._id && !form.image) return setFormErr(t('as.errNoImage'));
    try {
      const body = { word: form.word, category: form.category, aliases: form.aliases };
      if (form._id) {
        await updateSign(form._id, { ...body, image: form.changed ? form.image : undefined });
        setOk(t('as.updated'));
      } else {
        await createSign({ ...body, image: form.image });
        setOk(t('as.added'));
      }
      setForm(null);
      load();
    } catch (err) { setFormErr(errMsg(err)); }
  };

  const remove = async (s) => {
    if (!window.confirm(t('as.confirmDelete', { word: s.word }))) return;
    try { await deleteSign(s._id); setOk(t('as.deleted')); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  const bulkUpload = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const failed = [];
    setBulk({ done: 0, total: files.length, failed });
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      try {
        if (!f.type.startsWith('image/')) throw new Error(t('as.notImage'));
        if (f.size > MAX_BYTES) throw new Error(t('as.over600'));
        await upsertSign({ word: wordFromName(f.name), image: await readFile(f) });
      } catch (err) { failed.push(`${f.name} (${errMsg(err)})`); }
      setBulk({ done: i + 1, total: files.length, failed: [...failed] });
    }
    setOk(t('as.uploadedN', { ok: files.length - failed.length, total: files.length }));
    load();
  };

  const dismiss = async (m) => { await dismissMissingWord(m._id).catch(() => {}); loadMissing(); };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
        <h1 className="h3 m-0">{t('as.title')}</h1>
        <div className="d-flex gap-2">
          <input ref={bulkRef} type="file" accept="image/*" multiple hidden onChange={bulkUpload} />
          <button className="btn btn-outline-secondary" onClick={() => bulkRef.current.click()}>{t('as.bulk')}</button>
          <button className="btn btn-primary" onClick={() => { setFormErr(''); setForm({ ...blank }); }}>{t('as.add')}</button>
        </div>
      </div>
      <Alert onClose={() => { setError(''); list.setError(''); }}>{error || list.error}</Alert>
      <Alert type="success" onClose={() => setOk('')}>{ok}</Alert>
      {bulk && (
        <Alert type={bulk.failed.length ? 'warning' : 'info'} onClose={bulk.done === bulk.total ? () => setBulk(null) : undefined}>
          {t('as.uploading', { done: bulk.done, total: bulk.total })}
          {bulk.failed.length > 0 && <div className="small mt-1">{t('as.skipped', { list: bulk.failed.join(', ') })}</div>}
        </Alert>
      )}

      {missing.length > 0 && (
        <div className="panel mb-3">
          <div className="d-flex justify-content-between flex-wrap gap-2">
            <h2 className="h6 mb-2">{t('as.missingTitle')}</h2>
            <span className="small text-muted">{t('as.missingHint')}</span>
          </div>
          <div className="d-flex flex-wrap gap-2">
            {missing.map((m) => (
              <span className="chip" key={m._id}>{m.word} <b>×{m.count}</b>
                <button onClick={() => { setFormErr(''); setForm({ ...blank, word: m.word }); }}>{t('as.addShort')}</button>
                <button onClick={() => dismiss(m)} aria-label={t('as.dismiss', { word: m.word })}>✕</button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="d-flex flex-wrap gap-2 mb-3">
        <SearchInput value={list.q} onChange={list.setQ} placeholder={t('as.searchPh')} />
        <select className="form-select" style={{ maxWidth: 190 }} value={list.filters.category || ''} onChange={(e) => list.setFilter('category', e.target.value)} aria-label={t('as.filterCat')}>
          <option value="">{t('as.allCats')}</option>
          {(list.extra.categories || []).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <SortSelect value={list.sortValue} onChange={list.setSortValue} options={SORTS} />
      </div>

      {!list.items ? <Spinner /> : list.items.length === 0 ? (
        <div className="panel text-center py-4">{t('as.none')}</div>
      ) : (
        <div className="row g-3">
          {list.items.map((s) => (
            <div className="col-6 col-md-4 col-xl-3 col-xxl-2" key={s._id}>
              <div className="panel sign-admin-card p-2">
                <img src={apiAssetUrl(s.imagePath)} alt={s.word} width="160" height="160" loading="lazy" />
                <div className="fw-semibold mt-2">{s.word}</div>
                <div className="small text-muted">{s.category}{s.isPlaceholder && <span className="badge text-bg-secondary ms-1">{t('as.placeholder')}</span>}</div>
                {s.aliases?.length > 0 && <div className="small text-muted text-truncate" title={s.aliases.join(', ')}>{t('as.also', { list: s.aliases.join(', ') })}</div>}
                <div className="d-flex gap-1 mt-2">
                  <button className="btn btn-sm btn-outline-primary" onClick={() => { setFormErr(''); setForm({ ...s, aliases: (s.aliases || []).join(', '), changed: false }); }}>{t('au.edit')}</button>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => remove(s)}>{t('common.delete')}</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      <Pagination pagination={list.pagination} onChange={list.setPage} disabled={list.loading} />

      {form && (
        <Modal title={form._id ? t('as.edit') : t('as.add')} onClose={() => setForm(null)}>
          <Alert>{formErr}</Alert>
          <form onSubmit={save}>
            <label className="form-label" htmlFor="sw">{t('as.fWord')}</label>
            <input id="sw" className="form-control mb-3" value={form.word} onChange={(e) => setForm({ ...form, word: e.target.value })} placeholder={t('as.phWord')} />
            <label className="form-label" htmlFor="sa">{t('as.fAliases')}</label>
            <input id="sa" className="form-control mb-3" value={form.aliases} onChange={(e) => setForm({ ...form, aliases: e.target.value })} placeholder={t('as.phAliases')} />
            <label className="form-label" htmlFor="sc">{t('as.fCategory')}</label>
            <input id="sc" className="form-control mb-3" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <label className="form-label" htmlFor="si">{t('as.fImage')}</label>
            <input id="si" type="file" accept="image/*" className="form-control mb-3" onChange={pickFile} />
            {(form.image || form.imagePath) && <img src={form.image || apiAssetUrl(form.imagePath)} alt={t('as.preview')} className="sign-preview mb-3" />}
            <button className="btn btn-primary">{form._id ? t('common.saveChanges') : t('as.add')}</button>
          </form>
        </Modal>
      )}
    </>
  );
}
