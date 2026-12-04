import { createElement as h } from 'react';

export default function AtlasView({ ownedRelics, relics, t }) {
  return [
    h('header', { key: 'ah', className: 'bm-center-head' },
      h('div', null, h('div', { className: 'bm-head-title' }, `${t('atlasTitle')} (${ownedRelics.size}/${relics.length})`), h('div', { className: 'bm-head-sub' }, t('atlasSub')))),
    h('div', { key: 'ab', className: 'bm-subview' },
      h('div', { className: 'bm-atlas-grid' }, relics.map(item => {
        const has = ownedRelics.has(item.id);
        return h('article', { key: item.id, className: `bm-relic ${has ? '' : 'locked'}` },
          h('span', { style: { fontSize: '11px', color: 'var(--bm-gold)', fontWeight: 600 } }, has ? t('collected') : t('locked')),
          h('strong', { style: { fontSize: '14px' } }, has ? (t('localeCode') === 'en' ? item.en : item.name) : t(item.rarity)),
          h('small', { style: { fontSize: '12px', color: 'var(--bm-ink-3)', lineHeight: 1.5 } }, has ? (t('localeCode') === 'en' ? item.descEn : item.desc) : '—'));
      }))),
  ];
}
