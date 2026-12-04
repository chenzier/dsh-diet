import { useRef } from 'react';
import { drawSprite, useCanvas, useSprite } from './vesselCanvas.js';

const tileLabels = {
  zh: { bottle: '漂流瓶', island: '浅滩岛', current: '洋流', lighthouse: '灯塔', market: '浮市', storm: '阵雨' },
  en: { bottle: 'Bottle', island: 'Cove', current: 'Current', lighthouse: 'Beacon', market: 'Market', storm: 'Squall' },
};

export default function ChartCanvas({ voyage, points, tiles, chapterTarget, tone, t }) {
  const canvas = useRef(null);
  const position = useRef(voyage.position);
  const sprite = useSprite(voyage.currentVessel);

  useCanvas(canvas, (ctx, w, h, now, elapsed) => {
    const delta = voyage.position - position.current;
    const moving = now !== 0 && Math.abs(delta) > 0.04;
    position.current = moving ? position.current + delta * (1 - Math.exp(-elapsed / 190)) : voyage.position;
    const isPaper = tone === 'paper';
    const lang = t('localeCode') === 'en' ? 'en' : 'zh';

    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (isPaper) {
      g.addColorStop(0, '#eef3f2'); g.addColorStop(0.5, '#dce8e8'); g.addColorStop(1, '#c8dce0');
    } else {
      g.addColorStop(0, '#121b23'); g.addColorStop(0.5, '#172632'); g.addColorStop(1, '#1d3240');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isPaper ? 'rgba(29, 78, 66, 0.065)' : 'rgba(237, 234, 226, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 32; x < w; x += 52) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 32; y < h; y += 44) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const pad = 28;
    const pt = day => {
      const f = day / voyage.totalDays;
      return [pad + f * (w - pad * 2), h * (0.58 + Math.sin(f * Math.PI * 3.1) * 0.16)];
    };

    points.forEach(({ day }) => {
      const [mx, my] = pt(day);
      [16, 26].forEach((r, idx) => {
        ctx.beginPath();
        ctx.strokeStyle = isPaper ? `rgba(29, 78, 66, ${idx === 0 ? 0.09 : 0.05})` : `rgba(130, 180, 195, ${idx === 0 ? 0.1 : 0.05})`;
        ctx.ellipse(mx, my, r * 1.15, r * 0.7, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
    });

    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = isPaper ? 'rgba(28, 27, 24, 0.24)' : 'rgba(237, 234, 226, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let d = 0; d <= voyage.totalDays; d += 3) {
      const [x, y] = pt(d);
      if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    const [sx, sy] = pt(position.current);
    ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let d = 0; d <= Math.max(0.5, position.current); d += 2) {
      const [x, y] = pt(d);
      if (d === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(sx, sy);
    ctx.stroke();

    (tiles || []).forEach(({ day, type }) => {
      if (type === 'port') return;
      const dist = day - position.current;
      if (dist > 14 || dist < -2) return;
      const [tx, ty] = pt(day);
      const near = dist > 0 && dist <= 6;
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = near ? (isPaper ? '#a87b2d' : '#d4a955') : (isPaper ? '#ffffff' : '#233442');
      ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
      ctx.lineWidth = 1.1;
      const sz = near ? 6 : 4;
      ctx.fillRect(-sz / 2, -sz / 2, sz, sz);
      ctx.strokeRect(-sz / 2, -sz / 2, sz, sz);
      ctx.restore();
      if (near) {
        ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = isPaper ? '#7a5920' : '#d4a955';
        ctx.fillText(tileLabels[lang][type] || '', tx, ty - 10);
      }
    });

    points.forEach(({ day }) => {
      const [mx, my] = pt(day);
      const reached = day <= position.current;
      ctx.beginPath();
      ctx.fillStyle = reached ? (isPaper ? '#1d4e42' : '#4db398') : (isPaper ? '#faf9f6' : '#161d24');
      ctx.strokeStyle = isPaper ? '#1d4e42' : '#4db398';
      ctx.lineWidth = 1.5;
      ctx.arc(mx, my, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    if (chapterTarget > voyage.position) {
      const [portX, portY] = pt(chapterTarget);
      ctx.strokeStyle = ctx.fillStyle = isPaper ? '#7a5920' : '#d4a955';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(portX, portY);
      ctx.lineTo(portX, portY - 18);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(portX, portY - 18);
      ctx.lineTo(portX + 10, portY - 14);
      ctx.lineTo(portX, portY - 10);
      ctx.fill();
    }

    const size = 64;
    const bob = now ? Math.sin(now / 420) * 1.8 : 0;
    ctx.fillStyle = isPaper ? 'rgba(29, 78, 66, 0.14)' : 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(sx, sy + 6, 17, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    const anim = moving ? 'sailing' : voyage.animation;
    drawSprite(ctx, sprite, anim, now, sx - size / 2, sy - size * 0.68 + bob, size);
  });

  return <canvas ref={canvas} className="bm-chart" role="img" aria-label={t('map')} />;
}
