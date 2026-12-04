import App from './App.jsx';
import DietIcon from './components/DietIcon.jsx';
import { messages } from './i18n.js';

const panelId = 'dsh-diet';

export default {
  inject: ['slots', 'locale'],
  apply(ctx) {
    ctx.effect(() => ctx.locale.register(panelId, messages));
    const translate = ctx.locale.bind(panelId);
    ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: panelId, locale: panelId }, App));
    ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
      name: 'sidebar.panellist', id: panelId, order: 8, locale: panelId, label: () => translate('title'),
    }, DietIcon));
  },
};
