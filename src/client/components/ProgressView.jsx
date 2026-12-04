import { useEffect, useState } from 'react';
import { request } from '../api.js';
import { entryText } from '../i18n.js';

export const periods = ['day', 'week', 'month'];

function dateRange(date, period, today) {
  const start = new Date(`${date}T00:00:00Z`);
  let end = new Date(start);
  if (period === 'week') {
    start.setUTCDate(start.getUTCDate() - (start.getUTCDay() + 6) % 7);
    end = new Date(start);
    end.setUTCDate(end.getUTCDate() + 6);
  } else if (period === 'month') {
    start.setUTCDate(1);
    end.setUTCMonth(end.getUTCMonth() + 1, 0);
  }
  const from = start.toISOString().slice(0, 10);
  const last = end.toISOString().slice(0, 10);
  return { from, to: last > today ? today : last };
}

export default function ProgressView({ t, timeline, date, defaultPeriod }) {
  const { today } = timeline;
  const [period, setPeriod] = useState(defaultPeriod);
  const [result, setResult] = useState(null);
  const { from, to } = dateRange(date, period, today);
  const rangeKey = `${from}:${to}`;

  useEffect(() => {
    const controller = new AbortController();
    request({ signal: controller.signal }, `?${new URLSearchParams({ from, to })}`).then(data => {
      if (!controller.signal.aborted) setResult({ rangeKey, entries: data.entries });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ rangeKey, error: true });
    });
    return () => controller.abort();
  }, [from, to, rangeKey, timeline]);

  const active = result?.rangeKey === rangeKey ? result : null;
  const entries = active?.entries;
  const movement = entries?.filter(entry => ['training', 'activity'].includes(entry.kind)) ?? [];
  const totals = entries && [
    ['movementCount', movement.length],
    ['movementDays', new Set(movement.map(entry => entry.date)).size],
    ['restDays', new Set(entries.filter(entry => entry.kind === 'rest').map(entry => entry.date)).size],
    ['earnedCoins', entries.reduce((total, entry) => total + (entry.coins ?? 0), 0)],
  ];

  return <section className="bm-voyage-progress" aria-label={t('progressNav')}>
      <div className="bm-section-toolbar">
        <h2>{t('progressNav')}</h2>
        <div className="bm-period" role="group" aria-label={t('progressPeriod')}>
          {periods.map(value => <button key={value} type="button" className="bm-q-btn" aria-pressed={period === value}
            onClick={() => setPeriod(value)}>{t(value)}</button>)}
        </div>
      </div>
      <div className="bm-head-sub">{from === to ? from : `${from} – ${to}`}</div>
      {active?.error ? <p role="alert">{t('unavailable')}</p> : !entries ? <p role="status">{t('loading')}</p> : <>
        <dl className="bm-progress-totals">{totals.map(([label, count]) => <div key={label}>
          <dt>{t(label)}</dt><dd>{count}</dd>
        </div>)}</dl>
        {entries.length ? <ul className="bm-log-list">{entries.map(entry => <li key={entry.id} className="bm-log-row">
          <div><strong>{entryText(entry, t)}</strong><div className="bm-head-sub">{entry.date} · {t(entry.kind)}</div></div>
          {Boolean(entry.coins) && <span className="bm-progress-coins">+{entry.coins} {t('coins')}</span>}
        </li>)}</ul> : <p className="bm-head-sub">{t('empty')}</p>}
      </>}
  </section>;
}
