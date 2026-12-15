import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LangContext';
import { CAN_RECORD, ROLE_KEYS } from '../constants/roles.js';
import { ROUTES } from '../constants/routes.js';
import RoleBadge from '../components/RoleBadge';
import Waveform from '../components/Waveform';
import Icon from '../components/Icon';

const SENTENCES = [
  'Hello class, today we will learn something new.',
  'Please ask a question if you do not understand.',
  'Thank you everyone, the exam is next week.',
];
const EMOJI = { hello: '👋', class: '🏫', learn: '🧠', please: '🤲', question: '❓', understand: '💡', thank: '🙏', exam: '📝' };

function HeroDemo() {
  const [s, setS] = useState(0);
  const [n, setN] = useState(0);
  const words = SENTENCES[s].split(' ');

  useEffect(() => {
    const t = setTimeout(() => {
      if (n < words.length) setN(n + 1);
      else { setN(0); setS((s + 1) % SENTENCES.length); }
    }, n < words.length ? 420 : 2200);
    return () => clearTimeout(t);
  }, [n, s, words.length]);

  const shown = words.slice(0, n);
  const signs = shown.map((w) => w.toLowerCase().replace(/[^a-z]/g, '')).filter((w) => EMOJI[w]);

  return (
    <div className="device" aria-hidden="true">
      <div className="device-bar"><span className="rec"><i /> Live</span><span>Sound-to-Sight</span></div>
      <Waveform active bars={44} height={70} />
      <div className="device-caption">
        {shown.map((w, i) => <span key={i} className={`w ${EMOJI[w.toLowerCase().replace(/[^a-z]/g, '')] ? 'sg' : ''}`}>{w} </span>)}
        <span className="cursor" />
      </div>
      <div className="device-signs">
        {signs.slice(-4).map((w, i) => (
          <div className="mini-sign" key={`${w}-${i}`}><span>{EMOJI[w]}</span><small>{w}</small></div>
        ))}
      </div>
    </div>
  );
}

const FEATURES = [
  ['mic', 'live', ''],
  ['video', 'video', 'amber'],
  ['hand', 'signs', 'mint'],
  ['globe', 'translate', ''],
  ['share', 'share', 'amber'],
  ['shield', 'admin', 'mint'],
];

export default function Home() {
  const { user } = useAuth();
  const { t } = useLang();
  const canLive = user && CAN_RECORD(user.role);
  const chips = ['live', 'video', 'signs', 'spell', 'urdu', 'share', 'contrast', 'full'].map((k) => t(`home.chip.${k}`));

  // The main button depends on who is looking: only teachers/admins can start live captions
  const primary = canLive
    ? <Link to={ROUTES.live} className="btn btn-primary btn-lg">{t('home.cta.start')}</Link>
    : user
      ? <Link to={ROUTES.shared} className="btn btn-primary btn-lg">{t('home.cta.readShared')}</Link>
      : <Link to={ROUTES.login} className="btn btn-primary btn-lg">{t('home.cta.teacherLogin')}</Link>;

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="eyebrow"><i /> {t('home.eyebrow')}</span>
              <h1 className="hero-title">{t('home.title1')} <span className="grad-text">{t('home.title2')}</span></h1>
              <p className="hero-lead">{t('home.lead')}</p>
              <div className="d-flex flex-wrap gap-2 mt-4">
                {primary}
                {canLive && <Link to={ROUTES.video} className="btn btn-outline-secondary btn-lg">{t('home.cta.video')}</Link>}
              </div>
              <p className="hero-note mt-3">{t('home.note')}</p>
            </div>
            <div className="col-lg-6"><HeroDemo /></div>
          </div>
        </div>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[...chips, ...chips].map((c, i) => <span key={i}>{c}</span>)}
        </div>
      </div>

      <section className="container section">
        <h2 className="section-title">{t('home.how.title')}</h2>
        <div className="row g-3">
          {['01', '02', '03'].map((n, i) => (
            <div className="col-md-4" key={n}>
              <div className="panel step lift"><div className="step-num">{n}</div><h3 className="h4 mt-2">{t(`home.step${i + 1}.t`)}</h3><p className="text-muted mb-0">{t(`home.step${i + 1}.d`)}</p></div>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.features.title')}</h2>
        <div className="row g-3 mt-1">
          {FEATURES.map(([icon, key, tone]) => (
            <div className="col-md-6 col-lg-4" key={key}>
              <div className="panel lift h-100">
                <div className={`feature-icon ${tone}`}><Icon name={icon} /></div>
                <h3 className="h5">{t(`home.f.${key}.t`)}</h3>
                <p className="text-muted mb-0">{t(`home.f.${key}.d`)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">{t('home.roles.title')}</h2>
        <div className="row g-3">
          {ROLE_KEYS.map((r) => (
            <div className="col-md-4" key={r}>
              <div className={`panel h-100 role-card rc-${r}`}>
                <RoleBadge role={r} size="lg" />
                <p className="fw-semibold mt-3 mb-1">{t(`role.${r}.tag`)}</p>
                <p className="text-muted mb-0">{t(`role.${r}.desc`)}</p>
              </div>
            </div>
          ))}
        </div>
        <div className="cta-band">
          <h2 className="section-title">{t('home.cta.band')}</h2>
          <div className="d-flex justify-content-center flex-wrap gap-2 mt-3">
            {canLive && <Link to={ROUTES.live} className="btn btn-primary btn-lg">{t('home.cta.try')}</Link>}
            {!user && <Link to={ROUTES.register} className="btn btn-primary btn-lg">{t('home.cta.create')}</Link>}
            {user && !canLive && <Link to={ROUTES.shared} className="btn btn-primary btn-lg">{t('home.cta.readShared')}</Link>}
          </div>
        </div>
      </section>
    </>
  );
}
