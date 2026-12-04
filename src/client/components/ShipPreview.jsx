import { createElement as h, useRef } from 'react';
import { drawSprite, useCanvas, useSprite } from './vesselCanvas.js';

export default function ShipPreview({ id, name, zoom }) {
  const canvas = useRef(null);
  const sprite = useSprite(id);
  useCanvas(canvas, (ctx, w, h, now) => {
    ctx.clearRect(0, 0, w, h);
    const size = zoom ? Math.min(w, h) * 0.58 * zoom : Math.min(w, h, 92);
    drawSprite(ctx, sprite, 'idle', now, (w - size) / 2, (h - size) / 2, size);
  });
  return h('canvas', { ref: canvas, className: 'bm-ship-canvas', role: 'img', 'aria-label': name });
}
