export default function VoyageDatePicker({ t, date, today, onChange }) {
  const calendarDate = new Date(`${date}T00:00:00Z`);
  const locale = t('localeCode');
  const shortDate = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(calendarDate);
  const fullDate = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(calendarDate);
  return <label className="bm-header-date" title={fullDate}>
    <time dateTime={date} aria-hidden="true">{shortDate}</time>
    <span aria-hidden="true">⌄</span>
    <input type="date" aria-label={t('pickVoyageDate')} value={date} max={today} min="0001-01-01"
      onClick={event => event.currentTarget.showPicker?.()}
      onKeyDown={event => {
        if ((event.key === 'Enter' || event.key === ' ') && event.currentTarget.showPicker) {
          event.preventDefault();
          event.currentTarget.showPicker();
        }
      }}
      onChange={event => {
        if (event.target.validity.valid && event.target.value) onChange(event.target.value);
      }} />
  </label>;
}
