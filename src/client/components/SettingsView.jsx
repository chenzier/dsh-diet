import { periods } from './ProgressView.jsx';

export default function SettingsView({ t, tone, setTone, defaultPeriod, setDefaultPeriod, timeline, pending, mutate }) {
  const chapterPeriod = timeline.voyage.chapterGoal?.periodDays;
  return <>
    <header className="bm-center-head"><div className="bm-head-title">{t('settingsNav')}</div></header>
    <div className="bm-subview">
      <div className="bm-settings-list">
        <label className="bm-setting-row">
          <span>{t('appearance')}</span>
          <select className="bm-r-input" value={tone} onChange={event => setTone(event.target.value)}>
            <option value="paper">{t('paper')}</option><option value="ink">{t('ink')}</option>
          </select>
        </label>
        <label className="bm-setting-row">
          <span>{t('defaultProgress')}</span>
          <select className="bm-r-input" value={defaultPeriod} onChange={event => setDefaultPeriod(event.target.value)}>
            {periods.map(period => <option key={period} value={period}>{t(period)}</option>)}
          </select>
        </label>
        {chapterPeriod && <label className="bm-setting-row">
          <span>{t('chapterPeriod')}</span>
          <select className="bm-r-input" value={chapterPeriod} disabled={Boolean(pending)}
            onChange={event => void mutate({ action: 'set_chapter_period', periodDays: Number(event.target.value) })}>
            {timeline.allowedChapterPeriods.map(days => <option key={days} value={days}>{days} {t('days')}</option>)}
          </select>
        </label>}
      </div>
    </div>
  </>;
}
