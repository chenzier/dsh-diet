import { useEffect, useState } from 'react';

const quickPresets = {
  zh: ['散步', '拉伸', '骑车', '力量练习'],
  en: ['Walk', 'Stretch', 'Bike ride', 'Strength work'],
};

export default function CheckinPanel({ t, voyage, pending, mutate, flashToast }) {
  const [text, setText] = useState('');
  const [rolling, setRolling] = useState(false);
  const [dieValue, setDieValue] = useState(1);
  const disabled = rolling || Boolean(pending) || Boolean(voyage.pendingEncounter);
  const presets = quickPresets[t('localeCode')] ?? quickPresets.zh;

  useEffect(() => {
    if (!rolling) return;
    const timer = setInterval(() => setDieValue(previous => (previous % 6) + 1), 70);
    return () => clearInterval(timer);
  }, [rolling]);

  async function checkin(event) {
    event.preventDefault();
    if (disabled) return;
    setRolling(true);
    const [result] = await Promise.all([
      mutate({ action: 'checkin', text, locale: t('localeCode') }),
      new Promise(resolve => setTimeout(resolve, 620)),
    ]);
    setRolling(false);
    if (result) {
      setText('');
      flashToast(`${t('rolled')} ${result.roll} · ${t('steps')} ${result.moved} · +${result.coinsEarned} ${t('coins')}`);
    }
  }

  return <form className="bm-r-sec bm-checkin-form" aria-label={t('checkin')} onSubmit={checkin}>
    <div className="bm-checkin-options">
      <div className="bm-rail-heading">
        <span className="bm-r-title">{t('checkin')}</span>
        {voyage.nextRollBonus > 0 && <span className="bm-tag-pill live">{t('luckyBuff')} +{voyage.nextRollBonus}</span>}
      </div>
      <div className="bm-q-row">
        {presets.map(chip => <button key={chip} type="button" className="bm-q-btn" aria-pressed={text === chip}
          disabled={disabled} onClick={() => setText(chip)}>{chip}</button>)}
      </div>
    </div>
    <div className="bm-checkin-entry">
      <input className="bm-r-input" aria-label={t('todayDetails')} placeholder={t('todayDetails')} maxLength={2000}
        value={text} onChange={event => setText(event.target.value)} />
      <div className="bm-roll-row">
        {rolling && <span className="bm-die rolling" aria-hidden="true">{dieValue}</span>}
        <button type="submit" className="bm-btn-primary" style={{ flex: 1 }} disabled={disabled}>{t(rolling ? 'rolling' : 'roll')}</button>
      </div>
    </div>
  </form>;
}
