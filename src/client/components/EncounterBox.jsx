import { crewCopy } from '../i18n.js';

export default function EncounterBox({ t, crew, encounter, chapterClears, pending, mutate, flashToast, dismiss }) {
  const lang = t('localeCode');
  const isEnglish = lang === 'en';

  async function resolve(choiceIndex) {
    const result = await mutate({ action: 'resolve_encounter', choiceIndex });
    if (result?.outcome) flashToast(isEnglish ? result.outcome.en : result.outcome.text);
  }

  if (!chapterClears.length && !encounter) return null;

  return <div className="bm-r-sec">
    {chapterClears.length > 0 && <div className="bm-enc-box bm-chapter-clear">
      <div className="bm-rail-heading">
        <strong>{t('chapterCleared')}</strong>
        <button type="button" className="bm-q-btn" onClick={dismiss}>{t('dismiss')}</button>
      </div>
      <div role="status">
        {chapterClears.map(chapter => <div key={chapter.chapterIndex}>
          <strong>{chapter[lang]} · +{chapter.rewardCoins} {t('coins')}</strong>
          <div>{isEnglish ? chapter.clearEn : chapter.clearZh}</div>
        </div>)}
      </div>
    </div>}
    {encounter && <article className="bm-enc-box">
      <div className="bm-rail-heading">
        <strong>{isEnglish ? encounter.enTitle : encounter.title}</strong>
        {encounter.cameoRole && <span className="bm-tag-pill">
          {crewCopy(crew, encounter.cameoRole, 'name', t)}
        </span>}
      </div>
      <div className="bm-enc-story">{isEnglish ? encounter.enStory : encounter.story}</div>
      {encounter.choices.map(choice => <button key={choice.index} type="button" className="bm-enc-opt"
        disabled={Boolean(pending)} onClick={() => resolve(choice.index)}>
        <strong>{isEnglish ? choice.enLabel : choice.label}</strong>
        <small>{isEnglish ? choice.enHint : choice.hint}</small>
      </button>)}
    </article>}
  </div>;
}
