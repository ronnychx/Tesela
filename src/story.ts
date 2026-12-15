// Imagen para stories (1080 × 1920): la tarjeta del recap centrada dentro de la zona segura,
// para que la barra de perfil de arriba y la caja de respuesta de abajo (Instagram, TikTok, WhatsApp) no tapen nada.
import { Habit } from './types';
import { C, F, PALETTE } from './theme';
import { pintaVetas } from './kintsugi';
import { GOLD_EDGE, goldLevel, loadMask } from './Bonsai';

export const STORY_W = 1080, STORY_H = 1920;
const SAFE_TOP = 250, SAFE_BOTTOM = 340, SAFE_SIDE = 80;

const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const im = new window.Image();
  im.onload = () => res(im);
  im.onerror = rej;
  im.src = src;
});

// El bonsái pintado a mano: franjas de color desde la maceta y recortado con la silueta del logo.
async function bonsaiCanvas(fill: { habit: Habit; share: number }[], w: number, h: number, gold: number, vetas = 0) {
  const mask = await loadImg(await loadMask());
  const cv = document.createElement('canvas');
  cv.width = Math.round(w); cv.height = Math.round(h);
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.elevado;
  ctx.fillRect(0, 0, cv.width, cv.height);
  let y = cv.height;
  for (const f of fill) {
    const hh = f.share * cv.height;
    const g = ctx.createLinearGradient(0, 0, cv.width, 0);
    g.addColorStop(0, PALETTE[f.habit.color].a);
    g.addColorStop(1, PALETTE[f.habit.color].b);
    ctx.fillStyle = g;
    ctx.fillRect(0, y - hh, cv.width, hh + 0.5);
    y -= hh;
  }
  pintaVetas(ctx, vetas, cv.width, cv.height); // kintsugi: venas de oro, recortadas con la silueta
  ctx.globalCompositeOperation = 'destination-in';
  // misma colocación que la máscara CSS (contain, centrada)
  const r = Math.min(cv.width / mask.width, cv.height / mask.height);
  const mw = mask.width * r, mh = mask.height * r;
  ctx.drawImage(mask, (cv.width - mw) / 2, (cv.height - mh) / 2, mw, mh);
  if (!gold) return { cv, pad: 0 };

  // Borde dorado: la silueta en oro, desplazada en círculo alrededor, con brillo; el bonsái encima.
  const t = Math.max(3, cv.width * 0.018), pad = Math.ceil(t + cv.width * 0.16);
  const sil = document.createElement('canvas');
  sil.width = cv.width; sil.height = cv.height;
  const sx = sil.getContext('2d')!;
  sx.drawImage(cv, 0, 0);
  sx.globalCompositeOperation = 'source-in';
  sx.fillStyle = GOLD_EDGE;
  sx.fillRect(0, 0, sil.width, sil.height);
  const out = document.createElement('canvas');
  out.width = cv.width + pad * 2; out.height = cv.height + pad * 2;
  const ox = out.getContext('2d')!;
  ox.save();
  const l = goldLevel(gold);
  ox.shadowColor = `rgba(255,210,77,${(0.25 + l * 0.15).toFixed(2)})`;
  ox.shadowBlur = cv.width * (0.012 + l * 0.024);
  for (let i = 0; i < Math.ceil(l / 2); i++) ox.drawImage(sil, pad, pad); // más pasadas = más brillo
  ox.restore();
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    ox.drawImage(sil, pad + Math.cos(ang) * t, pad + Math.sin(ang) * t);
  }
  ox.drawImage(cv, pad, pad);
  return { cv: out, pad };
}

export async function composeStory(
  cardUrl: string, cardW: number, cardH: number,
  bonsai: { x: number; y: number; w: number; h: number } | null,
  fill: { habit: Habit; share: number }[], glow?: Habit, gold = 0, vetas = 0,
) {
  const cv = document.createElement('canvas');
  cv.width = STORY_W; cv.height = STORY_H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.negro;
  ctx.fillRect(0, 0, STORY_W, STORY_H);
  if (glow) {
    const g = ctx.createRadialGradient(STORY_W / 2, STORY_H * 0.42, 0, STORY_W / 2, STORY_H * 0.42, STORY_W * 0.9);
    g.addColorStop(0, PALETTE[glow.color].a + '2e');
    g.addColorStop(1, PALETTE[glow.color].a + '00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, STORY_W, STORY_H);
  }
  // La tarjeta lo más grande posible dentro de la zona segura.
  const availW = STORY_W - SAFE_SIDE * 2, availH = STORY_H - SAFE_TOP - SAFE_BOTTOM;
  const s = Math.min(availW / cardW, availH / cardH);
  const w = cardW * s, h = cardH * s;
  const x0 = (STORY_W - w) / 2, y0 = SAFE_TOP + (availH - h) / 2;
  // Esquinas redondeadas como en la app (sin el cuadrado negro de fondo).
  const r = 24 * s;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + r, y0);
  ctx.arcTo(x0 + w, y0, x0 + w, y0 + h, r);
  ctx.arcTo(x0 + w, y0 + h, x0, y0 + h, r);
  ctx.arcTo(x0, y0 + h, x0, y0, r);
  ctx.arcTo(x0, y0, x0 + w, y0, r);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(await loadImg(cardUrl), x0, y0, w, h);
  ctx.restore();
  if (bonsai) {
    const k = 1.5; // se pinta a más resolución y se reduce
    const { cv: b, pad } = await bonsaiCanvas(fill, bonsai.w * s * k, bonsai.h * s * k, gold, vetas);
    const p = pad / k;
    ctx.drawImage(b, x0 + bonsai.x * s - p, y0 + bonsai.y * s - p, bonsai.w * s + p * 2, bonsai.h * s + p * 2);
  }
  return cv.toDataURL('image/png');
}

// Fondo de pantalla: el bonsái del mes solo, sobre negro, a la medida del móvil.
// Va por debajo del centro para que no lo tape el reloj de la pantalla de bloqueo, y con el mes en pequeño.
export async function composeWallpaper(fill: { habit: Habit; share: number }[], glow: Habit | undefined, gold: number, label: string, vetas = 0) {
  const sc = (globalThis as any).screen;
  const dpr = Math.min(3, (globalThis as any).devicePixelRatio || 3);
  let W = Math.round((sc?.width || 393) * dpr), H = Math.round((sc?.height || 852) * dpr);
  if (W > H) [W, H] = [H, W];
  const k = Math.min(1, 1440 / W); // tope de tamaño
  W = Math.round(W * k); H = Math.round(H * k);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.negro;
  ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * 0.58;
  if (glow) {
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.75);
    g.addColorStop(0, PALETTE[glow.color].a + '38');
    g.addColorStop(1, PALETTE[glow.color].a + '00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  const bw = W * 0.5, bh = bw * (703 / 844);
  const q = 1.5;
  const { cv: b, pad } = await bonsaiCanvas(fill, bw * q, bh * q, gold, vetas);
  const p = pad / q;
  ctx.drawImage(b, cx - bw / 2 - p, cy - bh / 2 - p, bw + p * 2, bh + p * 2);
  ctx.fillStyle = 'rgba(244,242,236,0.42)';
  ctx.font = `500 ${Math.round(W * 0.032)}px ${F.texto}`;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy + bh / 2 + W * 0.09);
  return { url: cv.toDataURL('image/png'), w: W, h: H };
}
