import ChartCanvas from './ChartCanvas.jsx';

export default function SeaChart({ t, timeline, tone, pending, mutate, openChart }) {
  const { voyage, milestones, boardTiles, theme, allowedChapterPeriods = [] } = timeline;
  const lang = t('localeCode');
  const ports = theme?.milestones ?? milestones;
  const nextPort = ports.find(port => port.day > voyage.position);
  const goal = timeline.chapterGoal ?? voyage.chapterGoal;
  const chapters = theme?.chapters ?? [];
  const chapter = goal && chapters[goal.chapterIndex % chapters.length];
  const chapterName = chapter?.[lang] ?? t('chapterPeriod');
  const target = goal ? goal.targetPosition - goal.startPosition : 0;
  const progress = target > 0 ? Math.max(0, Math.min(target, voyage.position - goal.startPosition)) : 0;

  return <>
    <div className="bm-chart-wrap">
      <ChartCanvas voyage={voyage} points={ports} tiles={boardTiles} chapterTarget={goal?.targetPosition} tone={tone} t={t} />
      <div className="bm-chart-cap">
        <span className="bm-chart-pill">{theme.vessels[voyage.currentVessel].displayName[lang]} · {voyage.position}/{voyage.totalDays}</span>
        <span className="bm-chart-pill">{nextPort ? `${nextPort[lang] ?? t(nextPort.id)} -${nextPort.day - voyage.position}` : t('reached')}</span>
      </div>
      {openChart && <button type="button" className="bm-btn-subtle bm-chart-open" onClick={openChart}>{t('openChart')}</button>}
    </div>
    {goal && <div className="bm-r-sec bm-chapter">
      <div className="bm-rail-heading">
        <strong>{chapterName}</strong>
        <div className="bm-period" role="group" aria-label={t('chapterPeriod')}>
          {allowedChapterPeriods.map(periodDays => <button key={periodDays} type="button" className="bm-q-btn"
            aria-pressed={goal.periodDays === periodDays} disabled={Boolean(pending)}
            onClick={() => { if (periodDays !== goal.periodDays) void mutate({ action: 'set_chapter_period', periodDays }); }}>
            {periodDays} {t('days')}
          </button>)}
        </div>
      </div>
      <progress aria-label={chapterName} max={target || 1} value={target ? progress : 1} />
      <small>{target > 0 ? `${t('chapterPort')} · ${goal.targetPosition} ${t('progress')} · ${progress}/${target}` : t('reached')}</small>
    </div>}
  </>;
}
