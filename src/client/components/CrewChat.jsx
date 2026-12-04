import { useEffect, useRef } from 'react';
import { crewCopy, messageText } from '../i18n.js';

const quickReplies = { deck: ['captain', 'coach', 'chef'], captain: ['captain', 'coach'], coach: ['coach', 'captain'], chef: ['chef', 'coach'] };

export default function CrewChat({ t, crew, activeThread, activeMsgs, drafts, setDrafts, pending, sendCrew, restToday, llmStatus }) {
  const scrollRef = useRef(null);
  const lastMessageId = activeMsgs.at(-1)?.id;
  const draft = drafts[activeThread] ?? '';
  const timeFormat = new Intl.DateTimeFormat(t('localeCode'), { hour: '2-digit', minute: '2-digit' });
  const live = llmStatus?.available;

  useEffect(() => {
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [activeThread, lastMessageId]);

  return <>
    <header className="bm-center-head">
      <div className="bm-head-left">
        <span className="bm-mono" data-role={activeThread}>{crewCopy(crew, activeThread, 'code', t)}</span>
        <div>
          <div className="bm-head-title">{crewCopy(crew, activeThread, 'name', t)}</div>
          <div className="bm-head-sub">{crewCopy(crew, activeThread, 'subtitle', t)}</div>
        </div>
      </div>
      <span className={`bm-tag-pill bm-model-pill ${live ? 'live' : ''}`}>
        {live ? `${llmStatus.provider} / ${llmStatus.model}` : t('offlineCrew')}
      </span>
    </header>
    <div className="bm-stream" ref={scrollRef} role="log">
      {!activeMsgs.length && <p className="bm-empty-chat">{t('noMessages')}</p>}
      {activeMsgs.map(message => {
        const own = message.sender === 'user';
        const { payload } = message;
        return <article key={message.id} className="bm-msg-row" data-own={String(own)}>
          {!own && <span className="bm-mono" data-role={message.sender}>{crewCopy(crew, message.sender, 'code', t)}</span>}
          <div style={{ minWidth: 0 }}>
            <small className="bm-msg-byline">
              {!own && `${crewCopy(crew, message.sender, 'name', t)} · `}{timeFormat.format(message.createdAt)}{payload.source === 'llm' && ' · AI'}
            </small>
            {message.type === 'card' ? <div className="bm-card-msg">
              <div className="bm-card-roll">{t(payload.mode === 'meal' ? 'meal' : 'activity')} · {t('rolled')} {payload.roll}</div>
              <div>{messageText(message, t)}</div>
              <div className="bm-card-steps">{t('steps')} {payload.moved} · +{payload.coins} {t('coins')} · {payload.position}/{payload.totalDays}</div>
            </div> : <div className="bm-bubble">{messageText(message, t)}</div>}
          </div>
        </article>;
      })}
    </div>
    <div className="bm-compose">
      <div className="bm-q-row">
        {quickReplies[activeThread].map(role => {
          const prompt = crewCopy(crew, role, 'quickPrompt', t);
          return <button key={role} type="button" className="bm-q-btn" disabled={Boolean(pending)}
            onClick={() => sendCrew(activeThread, prompt)}>{prompt}</button>;
        })}
      </div>
      <form className="bm-compose-form" onSubmit={event => { event.preventDefault(); void sendCrew(activeThread, draft); }}>
        <details className="bm-chat-actions" key={activeThread}>
          <summary className="bm-btn-subtle" aria-label={t('chatActions')} title={t('chatActions')}>⋯</summary>
          <div className="bm-chat-menu"><button type="button" className="bm-nav-btn" disabled={Boolean(pending)}
            onClick={event => { event.currentTarget.closest('details').open = false; void restToday(); }}>
            <span>{t('restToday')}<small>{t('restHelp')}</small></span>
          </button></div>
        </details>
        <input aria-label={t('message')} placeholder={t('message')} maxLength={2000} value={draft}
          onChange={event => setDrafts(previous => ({ ...previous, [activeThread]: event.target.value }))} />
        <button type="submit" className="bm-btn-primary" disabled={Boolean(pending) || !draft.trim()}>{t('send')}</button>
      </form>
    </div>
  </>;
}
