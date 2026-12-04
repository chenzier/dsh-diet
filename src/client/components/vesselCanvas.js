import { useEffect, useRef, useState } from 'react';
import { asset } from '../api.js';

function chromaKeyImage(image) {
  const off = document.createElement('canvas');
  off.width = image.naturalWidth;
  off.height = image.naturalHeight;
  const ctx = off.getContext('2d');
  ctx.drawImage(image, 0, 0);
  try {
    const idata = ctx.getImageData(0, 0, off.width, off.height);
    const d = idata.data;
    const r0 = d[0], g0 = d[1], b0 = d[2], a0 = d[3];
    if (a0 > 200) {
      for (let i = 0; i < d.length; i += 4) {
        if (Math.abs(d[i] - r0) < 26 && Math.abs(d[i + 1] - g0) < 26 && Math.abs(d[i + 2] - b0) < 26) {
          d[i + 3] = 0;
        }
      }
      ctx.putImageData(idata, 0, 0);
    }
    return off;
  } catch {
    return image;
  }
}

export function useSprite(id) {
  const [sprite, setSprite] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let url;
    Promise.all([asset(`${id}/vessel.json`, options), asset(`${id}/spritesheet.png`, options, 'blob')])
      .then(async ([manifest, blob]) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        const image = new Image();
        image.src = url;
        await image.decode();
        if (!controller.signal.aborted) setSprite({ id, manifest, image: chromaKeyImage(image) });
      }).catch(() => {
        if (!controller.signal.aborted) setSprite(null);
      });
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return sprite?.id === id ? sprite : null;
}

export function drawSprite(context, sprite, animation, elapsed, left, top, size) {
  if (!sprite) return;
  const { manifest, image } = sprite;
  const anim = manifest.animations[animation] ?? manifest.animations.idle;
  const index = Math.floor(elapsed * anim.fps / 1000);
  const frame = anim.frames[anim.looped ? index % anim.frames.length : Math.min(index, anim.frames.length - 1)];
  const { width, height, columns } = manifest.frame;
  context.imageSmoothingEnabled = false;
  context.drawImage(image, (frame % columns) * width, Math.floor(frame / columns) * height, width, height, left, top, size, size);
}

export function useCanvas(canvas, draw, logicalHeight) {
  const paint = useRef(draw);
  const dirty = useRef(true);
  paint.current = draw;
  dirty.current = true;
  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const context = element.getContext('2d');
    if (!context) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame;
    let last = 0;
    let width = element.clientWidth;
    let height = element.clientHeight;
    const observer = new ResizeObserver(() => {
      width = element.clientWidth;
      height = element.clientHeight;
      dirty.current = true;
    });
    observer.observe(element);
    const preferenceChanged = () => { dirty.current = true; };
    reduced.addEventListener('change', preferenceChanged);
    function render(now) {
      frame = requestAnimationFrame(render);
      if (document.hidden || (reduced.matches && !dirty.current) || now - last < 32 || !width || !height) return;
      const elapsed = Math.min(now - last, 66);
      last = now;
      const ratio = Math.min(devicePixelRatio, 2);
      const pw = Math.max(1, Math.round(logicalHeight ? width * logicalHeight / height : width * ratio));
      const ph = logicalHeight ?? Math.round(height * ratio);
      if (element.width !== pw || element.height !== ph) {
        element.width = pw; element.height = ph;
      }
      const scale = logicalHeight ? 1 : ratio;
      context.setTransform(scale, 0, 0, scale, 0, 0);
      paint.current(context, logicalHeight ? pw : width, logicalHeight ?? height, reduced.matches ? 0 : now, elapsed);
      dirty.current = false;
    }
    frame = requestAnimationFrame(render);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); reduced.removeEventListener('change', preferenceChanged); };
  }, [canvas, logicalHeight]);
}
