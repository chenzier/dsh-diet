import { useState } from 'react';
import SeaChart from './SeaChart.jsx';
import ShipPreview from './ShipPreview.jsx';
import ProgressView from './ProgressView.jsx';

export default function SailingView({ t, timeline, date, defaultPeriod, tone, pending, mutate, openDock, openToday }) {
  const [zoom, setZoom] = useState(1);
  const { currentVessel } = timeline.voyage;
  const { displayName, description } = timeline.theme.vessels[currentVessel];
  const language = t('localeCode');

  return <>
    <header className="bm-center-head">
      <div className="bm-head-title">{t('voyageNav')}</div>
      <div className="bm-period">
        {date !== timeline.today && <button type="button" className="bm-btn-subtle" onClick={openToday}>{t('today')}</button>}
        <button type="button" className="bm-btn-subtle" onClick={openDock}>{t('dockNav')}</button>
      </div>
    </header>
    <div className="bm-subview">
      <div className="bm-voyage-layout">
        <ProgressView key={date} {...{ t, timeline, date, defaultPeriod }} />
        <div className="bm-voyage-ship">
      <section className="bm-ship-stage" aria-label={t('currentShip')}>
        <ShipPreview id={currentVessel} name={displayName[language]} zoom={zoom} />
        <div className="bm-stage-caption">
          <div><div className="bm-head-sub">{t('currentShip')}</div><strong>{displayName[language]}</strong><div className="bm-head-sub">{description[language]}</div></div>
          <div className="bm-zoom" role="group" aria-label={t('shipZoom')}>
            <button type="button" className="bm-btn-subtle" aria-label={t('zoomOut')} disabled={zoom <= 0.5}
              onClick={() => setZoom(previous => previous - 0.25)}>−</button>
            <output aria-live="polite">{Math.round(zoom * 100)}%</output>
            <button type="button" className="bm-btn-subtle" aria-label={t('zoomIn')} disabled={zoom >= 1.5}
              onClick={() => setZoom(previous => previous + 0.25)}>+</button>
          </div>
        </div>
      </section>
      <section className="bm-large-chart" aria-label={t('map')}>
        <SeaChart {...{ t, timeline, tone, pending, mutate }} />
      </section>
        </div>
      </div>
    </div>
  </>;
}
