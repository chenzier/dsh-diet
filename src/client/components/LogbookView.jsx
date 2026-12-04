import { createElement as h } from 'react';
import { entryText } from '../i18n.js';

const entryKinds = ['meal', 'activity', 'training', 'rest', 'weight'];
export const emptyEntry = (date = '', kind = 'meal') => ({ id: null, kind, date, description: '', weight_kg: '', note: '' });

export default function LogbookView({ t, timeline, pending, mutate, entryDraft, setEntryDraft, range, setRange, setQuery }) {
  const { entries } = timeline;
  const requiredDescription = ['meal', 'activity'].includes(entryDraft.kind);
  const canSave = entryDraft.kind === 'weight' ? Number(entryDraft.weight_kg) > 0 : !requiredDescription || Boolean(entryDraft.description.trim());
  return [
    <header key="lh" className="bm-center-head"><div className="bm-head-title">{t('journal')}</div></header>,
    h('div', { key: 'lb', className: 'bm-subview' },
      h('form', {
        className: 'bm-log-form',
        onSubmit: e => {
          e.preventDefault();
          const { date, kind, id, description, level, weight_kg, note } = entryDraft;
          const detail = kind === 'weight' ? { weight_kg: Number(weight_kg), note } : { description, ...(id && level ? { level } : {}) };
          void mutate({ action: id ? 'edit' : 'add', id, date, kind, ...detail });
        },
      },
        h('select', { value: entryDraft.kind, onChange: e => setEntryDraft(p => ({ ...p, kind: e.target.value })) },
          entryKinds.map(k => h('option', { key: k, value: k }, t(k)))),
        h('input', { type: 'date', required: true, value: entryDraft.date, max: timeline.today, onChange: e => setEntryDraft(p => ({ ...p, date: e.target.value })) }),
        entryDraft.kind === 'weight'
          ? h('input', { type: 'number', step: 'any', min: '0.01', placeholder: t('weightKg'), value: entryDraft.weight_kg, onChange: e => setEntryDraft(p => ({ ...p, weight_kg: e.target.value })) })
          : h('input', { placeholder: t('placeholder'), value: entryDraft.description, onChange: e => setEntryDraft(p => ({ ...p, description: e.target.value })) }),
        h('button', { type: 'submit', className: 'bm-btn-primary', disabled: Boolean(pending) || !canSave }, t(entryDraft.id ? 'save' : 'entryForm'))),
      h('form', {
        style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' },
        onSubmit: e => { e.preventDefault(); setQuery({ params: `?${new URLSearchParams(range)}` }); },
      },
        h('input', { type: 'date', className: 'bm-r-input', style: { width: 'auto' }, value: range.from, max: timeline.today, onChange: e => setRange(p => ({ ...p, from: e.target.value })) }),
        h('input', { type: 'date', className: 'bm-r-input', style: { width: 'auto' }, value: range.to, max: timeline.today, onChange: e => setRange(p => ({ ...p, to: e.target.value })) }),
        h('button', { type: 'submit', className: 'bm-btn-subtle' }, t('filter'))),
      !entries.length ? h('p', { style: { color: 'var(--bm-ink-3)' } }, t('empty'))
        : h('ul', { className: 'bm-log-list' }, entries.map(entry =>
            h('li', { key: entry.id, className: 'bm-log-row' },
              h('div', null,
                h('span', null,
                  h('small', { style: { display: 'block', fontSize: '11.5px', color: 'var(--bm-ink-3)' } }, `${entry.date} · ${t(entry.kind)}${entry.dice ? ` · +${entry.dice}` : ''}`),
                  h('strong', { style: { fontWeight: 500, fontSize: '13.5px' } }, entryText(entry, t)))),
              h('div', { style: { display: 'flex', gap: '6px' } },
                h('button', { type: 'button', className: 'bm-btn-subtle', onClick: () => setEntryDraft({ ...emptyEntry(), ...entry }) }, t('update')),
                h('button', { type: 'button', className: 'bm-btn-subtle', onClick: () => { if (window.confirm(t('confirmDelete'))) void mutate({ action: 'delete', id: entry.id }); } }, t('remove'))))))),
  ];
}
