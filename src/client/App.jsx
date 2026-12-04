import { useEffect, useRef, useState } from 'react';
import css from './styles.css';
import { asset, post, request } from './api.js';
import { crewCopy, entryText } from './i18n.js';
import AtlasView from './components/AtlasView.jsx';
import DockView from './components/DockView.jsx';
import LogbookView, { emptyEntry } from './components/LogbookView.jsx';
import CrewChat from './components/CrewChat.jsx';
import VoyageScene from './components/VoyageScene.jsx';
import CheckinPanel from './components/CheckinPanel.jsx';
import EncounterBox from './components/EncounterBox.jsx';
import { periods } from './components/ProgressView.jsx';
import SailingView from './components/SailingView.jsx';
import SettingsView from './components/SettingsView.jsx';
import VoyageDatePicker from './components/VoyageDatePicker.jsx';

const roles = ['deck', 'captain', 'coach', 'chef'];
const pages = { home: 'voyageNav', checkin: 'checkin', log: 'logNav', atlas: 'atlasNav', dock: 'dockNav', settings: 'settingsNav' };
const visibility = ['open', 'closed'];

function usePreference(key, values, fallback) {
  const storageKey = `dsh-diet:${key}`;
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (values.includes(saved)) return saved;
    } catch {}
    return fallback;
  });
  useEffect(() => {
    try { localStorage.setItem(storageKey, value); } catch {}
  }, [storageKey, value]);
  return [value, setValue];
}

export default function App({ t }) {
  const [timeline, setTimeline] = useState(null);
  const [tone, setTone] = usePreference('tone', ['paper', 'ink'],
    typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'ink' : 'paper');
  const [defaultPeriod, setDefaultPeriod] = usePreference('progress-period', periods, 'day');
  const [view, setView] = useState('home');
  const [crewThread, setCrewThread] = useState('deck');
  const [selectedDate, setSelectedDate] = useState(null);
  const [contacts, setContacts] = usePreference('contacts', visibility, 'open');
  const [rightPanel, setRightPanel] = usePreference('right-panel', visibility, 'open');
  const [drafts, setDrafts] = useState({});
  const [chapterClears, setChapterClears] = useState([]);
  const [toast, setToast] = useState('');
  const [query, setQuery] = useState({ params: '' });
  const [range, setRange] = useState({ from: '', to: '' });
  const [entryDraft, setEntryDraft] = useState(() => emptyEntry());
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [catalog, setCatalog] = useState(null);
  const readAttempt = useRef('');
  const workspace = useRef(null);

  useEffect(() => {
    if (workspace.current) workspace.current.scrollTop = 0;
  }, [view]);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    request({ signal: controller.signal }, query.params).then(data => {
      if (controller.signal.aborted) return;
      setTimeline(data);
      setRange({ from: data.from, to: data.to });
      setEntryDraft(prev => (prev.date ? prev : { ...prev, date: data.today }));
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason.message);
    });
    return () => controller.abort();
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    asset('catalog.json', { signal: controller.signal }).then(res => setCatalog(res.items)).catch(() => {});
    return () => controller.abort();
  }, []);

  const activeThread = view === 'home' ? crewThread : null;
  const activeMsgs = activeThread && timeline ? timeline.threads[activeThread] : [];
  const activeUnread = activeThread && timeline ? timeline.unread[activeThread] : 0;
  const lastMsgId = activeMsgs.at(-1)?.id;

  useEffect(() => {
    if (!activeThread || !activeUnread) { readAttempt.current = ''; return; }
    const key = `${activeThread}:${lastMsgId}`;
    if (!pending && key !== readAttempt.current) {
      readAttempt.current = key;
      void mutate({ action: 'crew_mark_read', threadId: activeThread });
    }
  }, [activeThread, activeUnread, lastMsgId, pending]);

  function flashToast(msg) {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 3200);
  }

  async function mutate(change) {
    setPending(change.action);
    setError('');
    try {
      const result = await post(change);
      if (result.chapterClears?.length) setChapterClears(result.chapterClears);
      const refreshed = await request({}, query.params);
      setTimeline(refreshed);
      if (['add', 'edit', 'delete'].includes(change.action)) {
        if (change.action !== 'delete' || entryDraft.id === change.id) {
          setEntryDraft(emptyEntry(refreshed.today, entryDraft.kind));
        }
      }
      return result;
    } catch (reason) {
      setError(reason.message);
      return null;
    } finally {
      setPending('');
    }
  }

  async function sendCrew(threadId, text) {
    if (!text.trim()) return;
    if (await mutate({ action: 'crew_send', threadId, text })) {
      setDrafts(prev => (prev[threadId] === text ? { ...prev, [threadId]: '' } : prev));
    }
  }

  async function restToday() {
    if (await mutate({ action: 'rest' })) flashToast(t('rested'));
  }

  function openToday() {
    setSelectedDate(null);
    setView('voyage');
  }

  function openDate(date) {
    setSelectedDate(date === timeline.today ? null : date);
    setView('voyage');
  }

  if (!timeline) {
    return <section className="bm-ws bm-loading" data-tone={tone}>
      <style>{css}</style>
      <p role="status">{error ? t('unavailable') : t('loading')}</p>
    </section>;
  }

  const { voyage, crew, relics = [], entries } = timeline;
  const ownedRelics = new Set(voyage.collectedRelics || []);
  const date = selectedDate ?? timeline.today;
  const unreadCount = roles.reduce((total, role) => total + timeline.unread[role], 0);
  const showSide = rightPanel === 'open' || Boolean(voyage.pendingEncounter) || chapterClears.length > 0;
  const encounters = <EncounterBox {...{ t, crew, pending, mutate, flashToast, chapterClears }}
    encounter={voyage.pendingEncounter} dismiss={() => setChapterClears([])} />;
  const checkin = <CheckinPanel {...{ t, voyage, pending, mutate, flashToast }} />;

  const content = view === 'home' ? <div className="bm-page-home">
    <VoyageScene {...{ t, timeline }} openChart={openToday}>{checkin}</VoyageScene>
    <div className="bm-home-grid" data-wide={!showSide}>
      <section className="bm-home-card bm-chat-card">
        <div className="bm-crew-bar">
          <button type="button" className="bm-btn-subtle" aria-controls="diet-contacts" aria-expanded={contacts === 'open'}
            onClick={() => setContacts(contacts === 'open' ? 'closed' : 'open')}>
            {t('contactsSec')} {contacts === 'closed' && unreadCount > 0 && <span className="bm-badge">{unreadCount}</span>}
          </button>
          <div id="diet-contacts" role="group" aria-label={t('contactsSec')} hidden={contacts === 'closed'}>
            {roles.map(role => <button key={role} type="button" className="bm-q-btn" aria-pressed={role === activeThread}
              onClick={() => setCrewThread(role)}>{crewCopy(crew, role, 'name', t)}
              {timeline.unread[role] > 0 && <span className="bm-badge">{timeline.unread[role]}</span>}
            </button>)}
          </div>
          {rightPanel === 'closed' && <button type="button" className="bm-btn-subtle bm-rail-toggle"
            onClick={() => setRightPanel('open')}>{t('showRightPanel')}</button>}
        </div>
        <CrewChat {...{ t, crew, activeThread, activeMsgs, drafts, setDrafts, pending, sendCrew, restToday }} llmStatus={timeline.llmStatus} />
      </section>
      {showSide && <aside className="bm-home-side" aria-label={t('rightPanel')}>
        {encounters}
        {rightPanel === 'open' && <section className="bm-home-card bm-mini-log">
          <div className="bm-card-heading">
            <h2>{t('recentVoyage')}</h2>
            <div className="bm-mini-actions">
              <button type="button" className="bm-btn-subtle" onClick={() => setView('log')}>{t('logNav')}</button>
              <button type="button" className="bm-icon-btn" aria-label={t('hideRightPanel')}
                onClick={() => setRightPanel('closed')}>×</button>
            </div>
          </div>
          {entries.length ? entries.slice(0, 4).map(entry => <div key={entry.id} className="bm-mini-row">
            <span>{entryText(entry, t)}</span>{Boolean(entry.dice) && <b>+{entry.dice}</b>}<time dateTime={entry.date}>{entry.date}</time>
          </div>) : <p className="bm-mini-row">{t('empty')}</p>}
        </section>}
      </aside>}
    </div>
  </div>
    : view === 'voyage' ? <SailingView {...{ t, timeline, date, tone, pending, mutate, openToday }}
      defaultPeriod={selectedDate ? 'day' : defaultPeriod} openDock={() => setView('dock')} />
    : view === 'settings' ? <SettingsView {...{ t, tone, setTone, defaultPeriod, setDefaultPeriod, timeline, pending, mutate }} />
    : view === 'checkin' ? <div className="bm-subview bm-checkin-page">
      {encounters}<section className="bm-home-card">{checkin}</section>
      </div>
    : view === 'atlas' ? <AtlasView {...{ t, ownedRelics, relics }} />
    : view === 'dock' ? <DockView {...{ t, catalog, voyage, pending, mutate }} vessels={timeline.theme.vessels} />
    : <LogbookView {...{ t, timeline, pending, mutate, entryDraft, setEntryDraft, range, setRange, setQuery }} />;

  return <section className="bm-ws" data-tone={tone} ref={workspace}>
    <style>{css}</style>
    <header className="bm-topbar">
      <button type="button" className="bm-brand" onClick={() => setView('home')}>
        <span className="bm-brand-mark" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3v13M12 4l7 8h-7M3 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0" />
        </svg></span>{t('brand')}
      </button>
      <nav className="bm-tabs" aria-label={t('navigate')}>
        {Object.entries(pages).map(([id, label]) => <button key={id} type="button"
          aria-current={view === id || (id === 'home' && view === 'voyage') ? 'page' : undefined}
          onClick={() => setView(id)}>{t(label)}{id === 'atlas' && ` ${ownedRelics.size}/${relics.length}`}</button>)}
      </nav>
      <div className="bm-top-actions">
        <span className="bm-top-stat"><b>{voyage.streak}</b> {t('streak')}</span>
        <span className="bm-top-stat bm-coin-stat"><b>{voyage.coins}</b> {t('coins')}</span>
        <VoyageDatePicker t={t} date={view === 'voyage' ? date : timeline.today} today={timeline.today} onChange={openDate} />
        <button type="button" className="bm-icon-btn" aria-label={t('themeToggle')} title={t('themeToggle')}
          onClick={() => setTone(prev => prev === 'paper' ? 'ink' : 'paper')}>
          <span aria-hidden="true">{tone === 'paper' ? '☾' : '☼'}</span>
        </button>
      </div>
    </header>
    <main className="bm-main">
      {content}
      {toast && <div className="bm-toast" role="status">{toast}</div>}
      {error && <div className="bm-action-error bm-center-error" role="alert">{t(error === 'invalid' ? 'invalid' : 'unavailable')}</div>}
    </main>
  </section>;
}
