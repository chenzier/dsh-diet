import { useEffect, useRef, useState } from 'react';
import starter from '../../../assets/v4-assets/starter_sloop.png';
import cloudblade from '../../../assets/v4-assets/cloudblade_skiff.png';
import dragon from '../../../assets/v4-assets/dragon_prow.png';
import ghost from '../../../assets/v4-assets/ghost_lantern.png';
import yinglong from '../../../assets/v4-assets/yinglong_ark.png';
import { useCanvas } from './vesselCanvas.js';

const ships = { starter_sloop: starter, cloudblade_skiff: cloudblade, dragon_prow: dragon, ghost_lantern: ghost, yinglong_ark: yinglong };
const palettes = {
  day: { sky: ['#4a98dc', '#62aae4', '#7dbbea', '#9ccaee', '#bcdaf0', '#d9e9ee', '#f5efd2'], sea: ['#3d99bd', '#1a5c8c'], light: '#fff1a8', cloud: '#f5f9ff', land: '#7aa6bd', foam: '#e1f6fb' },
  dusk: { sky: ['#33296a', '#5c3a86', '#8e4592', '#c4538a', '#ec7060', '#fb9a5a', '#fed07a'], sea: ['#965478', '#24225c'], light: '#ffd77d', cloud: '#ffd2bf', land: '#4c3672', foam: '#ffc9a3' },
  night: { sky: ['#050a1e', '#080f2a', '#0c1738', '#112046', '#172a58', '#1f3668', '#2c4a82'], sea: ['#16346c', '#081438'], light: '#f5f2d8', cloud: '#2a3a6c', land: '#0e1b3e', foam: '#7f9ce0' },
};

function localLight() {
  const hour = new Date().getHours();
  if (hour >= 6 && hour < 17) return 'day';
  return hour >= 17 && hour < 20 ? 'dusk' : 'night';
}

function disc(context, x, y, radius) {
  for (let row = -radius; row <= radius; row++) {
    const span = Math.floor(Math.sqrt(radius * radius - row * row));
    context.fillRect(x - span, y + row, 2 * span + 1, 1);
  }
}

export default function VoyageScene({ t, timeline, openChart, children }) {
  const { voyage, theme } = timeline;
  const [light, setLight] = useState(localLight);
  const canvas = useRef(null);
  const ship = useRef(null);
  const position = useRef(voyage.position);
  const lastPosition = useRef(voyage.position);
  const vessel = theme.vessels[voyage.currentVessel].displayName[t('localeCode')];
  const ports = theme.milestones;
  const nextPort = ports.find(port => port.day > voyage.position);

  useEffect(() => {
    const timer = setInterval(() => setLight(localLight()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const moved = voyage.position > lastPosition.current;
    lastPosition.current = voyage.position;
    if (!moved || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const motion = ship.current?.animate([
      { translate: '0 0' }, { translate: '15px -3px', offset: .35 }, { translate: '0 0' },
    ], { duration: 680, easing: 'ease-out' });
    return () => motion?.cancel();
  }, [voyage.position]);

  useCanvas(canvas, (context, width, height, now, elapsed) => {
    const palette = palettes[light];
    const horizon = Math.round(height * .58);
    const time = now / 1000;
    const delta = voyage.position - position.current;
    position.current = now && Math.abs(delta) > .04 ? position.current + delta * (1 - Math.exp(-elapsed / 220)) : voyage.position;
    const offset = position.current * 21;
    palette.sky.forEach((color, index) => {
      context.fillStyle = color;
      context.fillRect(0, Math.floor(index * horizon / palette.sky.length), width, Math.ceil(horizon / palette.sky.length));
    });
    if (light === 'night') {
      context.fillStyle = '#a9c5ef';
      for (let star = 0; star < 43; star++) {
        context.fillRect((star * 131 + 41) % width, (star * 23 + 11) % Math.floor(horizon * .8), star % 11 === 0 ? 2 : 1, 1);
      }
    }
    const sunX = Math.round(width * .75);
    const sunY = light === 'dusk' ? horizon - 12 : Math.round(horizon * .43);
    context.fillStyle = palette.light;
    context.globalAlpha = .15;
    disc(context, sunX, sunY, 15);
    context.globalAlpha = 1;
    disc(context, sunX, sunY, 9);

    context.fillStyle = palette.cloud;
    for (let cloud = 0; cloud < 5; cloud++) {
      const span = width + 80;
      const x = Math.floor((((cloud * span / 5 - offset * .08 - time * (1 + cloud / 5)) % span + span) % span) - 40);
      const y = 9 + cloud * 13 % Math.floor(horizon * .65);
      context.fillRect(x + 5, y, 15, 3);
      context.fillRect(x, y + 3, 32, 4);
    }
    context.fillStyle = palette.land;
    for (let x = 0; x < width; x++) {
      const ridge = x + offset * .18;
      const peak = Math.floor(5 + 3 * Math.sin(ridge / 17) + 2 * Math.sin(ridge / 8));
      context.fillRect(x, horizon - peak, 1, peak);
    }
    const water = context.createLinearGradient(0, horizon, 0, height);
    water.addColorStop(0, palette.sea[0]);
    water.addColorStop(1, palette.sea[1]);
    context.fillStyle = water;
    context.fillRect(0, horizon, width, height - horizon);
    context.fillStyle = palette.light;
    context.globalAlpha = .28;
    for (let y = horizon + 1; y < height; y += 3) {
      const span = Math.round(4 + (y - horizon) / 3 + 3 * Math.sin(y + time * 3));
      context.fillRect(sunX - Math.floor(span / 2), y, span, 1);
    }
    context.fillStyle = palette.foam;
    for (let wave = 0; wave < 56; wave++) {
      const span = width + 36;
      const x = Math.floor(((wave * 181 - offset - time * (2 + wave % 3)) % span + span) % span) - 18;
      const y = horizon + 2 + (wave * 53) % (height - horizon - 2);
      context.fillRect(x, y, 5 + wave % 11, 1);
    }
    context.globalAlpha = 1;
    ports.forEach(port => {
      const x = Math.round(width * .38 + port.day * 21 - offset);
      if (x < -24 || x > width + 24) return;
      context.fillStyle = '#bc9565';
      context.fillRect(x - 15, horizon + 5, 34, 2);
      context.fillStyle = '#528367';
      context.fillRect(x - 10, horizon + 3, 23, 2);
      context.fillStyle = '#f4dfab';
      context.fillRect(x, horizon - 9, 1, 13);
      context.fillStyle = '#f07e64';
      context.fillRect(x + 1, horizon - 9, 7, 4);
    });
  }, 145);

  return <section className="bm-scene-card" aria-label={t('voyageNav')}>
    <div className="bm-scene-visual">
      <canvas className="bm-scene-canvas" ref={canvas} aria-hidden="true" />
      <img className="bm-scene-ship" ref={ship} src={ships[voyage.currentVessel] ?? starter} alt="" />
      <div className="bm-scene-vessel bm-scene-glass"><span>{t('currentShip')}</span><strong>{vessel}</strong></div>
    </div>
    <div className="bm-scene-deck">
      <div className="bm-scene-route">
        <div><span>{nextPort ? nextPort[t('localeCode')] ?? t(nextPort.id) : t('reached')}</span>
          <strong>{voyage.position}/{voyage.totalDays} {t('progress')}</strong></div>
        <progress aria-label={t('voyageNav')} max={voyage.totalDays} value={voyage.position} />
        <button type="button" className="bm-scene-link" onClick={openChart}>{t('openChart')} <span aria-hidden="true">↗</span></button>
      </div>
      {children}
    </div>
  </section>;
}
