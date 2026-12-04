import { createElement as h } from 'react';
import ShipPreview from './ShipPreview.jsx';

export default function DockView({ catalog, vessels, voyage, pending, mutate, t }) {
  const lang = t('localeCode');
  return [
    h('header', { key: 'dh', className: 'bm-center-head' },
      h('div', null, h('div', { className: 'bm-head-title' }, t('dockTitle')), h('div', { className: 'bm-head-sub' }, t('dockSub'))),
      h('span', { className: 'bm-tag-pill' }, `${t('balance')} · ${voyage.coins}`)),
    h('div', { key: 'db', className: 'bm-subview' },
      !catalog ? h('p', { style: { color: 'var(--bm-ink-3)' } }, t('loading'))
        : h('div', { className: 'bm-atlas-grid' }, catalog.map(({ id, price, rarity }) => {
            const owned = voyage.ownedVessels.includes(id);
            const current = voyage.currentVessel === id;
            const { displayName, description } = vessels[id];
            return h('article', { key: id, className: `bm-ship-card ${current ? 'current' : ''}` },
              h(ShipPreview, { id, name: displayName[lang] }),
              h('div', null,
                h('strong', { style: { display: 'block', fontSize: '13.5px' }, title: description[lang] }, displayName[lang]),
                h('small', { style: { fontSize: '11.5px', color: 'var(--bm-ink-3)' } }, `${t(rarity)} · ${price} ${t('coins')}`)),
              h('button', {
                type: 'button', className: current ? 'bm-btn-subtle' : 'bm-btn-primary',
                disabled: Boolean(pending) || current || (!owned && voyage.coins < price),
                onClick: () => mutate({ action: owned ? 'vessel_equip' : 'vessel_buy', vesselId: id }),
              }, t(current ? 'equipped' : owned ? 'equip' : 'buy')));
          }))),
  ];
}
