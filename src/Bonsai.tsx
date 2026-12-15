// El logo de Tesela como gráfico: se llena desde la maceta con los colores de cada hábito.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, Platform } from 'react-native';
import { Habit } from './types';
import { C, grad } from './theme';
import { WEB_ANIM, anim } from './motion';
import { ORO, ORO_BRILLO, RAMAS, VETAS, VETA_H } from './kintsugi';

const RATIO = 703 / 844;

// La máscara va como data URL para que también salga al guardar la imagen para stories.
let maskCache: string | null = null;
export const loadMask = async () => {
  if (maskCache) return maskCache;
  const blob = await (await fetch('./tree.png')).blob();
  maskCache = await new Promise<string>((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result as string);
    fr.onerror = rej;
    fr.readAsDataURL(blob);
  });
  return maskCache;
};

type Props = { fill: { habit: Habit; share: number }[]; width: number; instant?: boolean; reduce?: boolean; gold?: number; vetas?: number }; // gold: 0–1, cuánto brilla el borde. vetas: venas de oro (kintsugi), una por vuelta, hasta 3

// Borde dorado (cuando hay prioridades cumplidas): contorno con drop-shadow sobre la silueta y un brillo que respira.
// Hay 5 niveles: cuantas más prioridades cumplidas en el periodo, más brilla.
export const GOLD_EDGE = '#ffd24d';
export const goldLevel = (k: number) => (k <= 0 ? 0 : Math.min(5, Math.max(1, Math.ceil(k * 5))));
const edge = (glow: number, alpha: number) =>
  // los drop-shadow se acumulan: 4 de 0,8 px dan un contorno de ~1,6 px
  [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]
    .map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${GOLD_EDGE})`).join(' ') + ` drop-shadow(0 0 ${glow}px rgba(255,210,77,${alpha}))`;
let styled = false;
const injectStyle = () => {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  let css = '';
  for (let l = 1; l <= 5; l++) {
    const g = 2 + l * 2.4, a = (0.3 + l * 0.12).toFixed(2);
    css += `@keyframes tgold${l}{0%,100%{filter:${edge(g, +a)}}50%{filter:${edge(g * 1.9, Math.min(1, +a + 0.15))}}}`;
    css += `.tgold${l}{filter:${edge(g, +a)};animation:tgold${l} ${3.2 - l * 0.3}s ease-in-out infinite}`;
  }
  css += '.tgold-still{animation:none!important}';
  const el = document.createElement('style');
  el.textContent = css;
  document.head.appendChild(el);
};

const RISE = 1300; // lo que tarda en subir la franja de un hábito recién marcado
const pct = (x: number) => `${(x * 100).toFixed(2)}%`;
const START = 380; // espera a que termine la entrada de la pantalla
// Tarda entre 1,5 s (casi vacío) y 2,2 s (lleno), para que se vea subir aunque el mes vaya flojo.
const fillTime = (sum: number) => 1500 + 700 * Math.min(1, sum);

export default function Bonsai({ fill, width, instant, reduce, gold, vetas = 0 }: Props) {
  const height = Math.round(width * RATIO);
  const [mask, setMask] = useState<string | null>(maskCache);
  const [lit, setLit] = useState(!!reduce);
  const total = Math.min(1, fill.reduce((a, f) => a + f.share, 0));

  // Las franjas están siempre a su altura final. Una «tapa» del color del bonsái vacío las cubre
  // y se desliza hacia arriba para descubrirlas: solo se anima transform, que lo mueve la tarjeta
  // gráfica sin recalcular la página en cada fotograma.
  const cover = useRef<HTMLElement | null>(null);
  const shown = useRef(0); // hasta dónde está descubierto ahora mismo
  const [ghosts, setGhosts] = useState<{ habit: Habit; share: number }[]>([]);
  const prev = useRef<Record<string, { habit: Habit; share: number }>>({});
  const reveal = (from: number, to: number, opts: KeyframeAnimationOptions) =>
    anim(cover.current, [{ transform: `translateY(${-from * 100}%)` }, { transform: `translateY(${-to * 100}%)` }], { fill: 'backwards', ...opts });

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    loadMask().then((m) => alive && setMask(m)).catch(() => alive && setMask('./tree.png'));
    injectStyle();
    // Primer llenado: sube despacio desde la maceta. El borde dorado se enciende al terminar.
    if (!reduce && !instant) reveal(0, total, { duration: fillTime(total), delay: START, easing: 'cubic-bezier(.45,.05,.35,1)' });
    shown.current = total;
    const id2 = setTimeout(() => alive && setLit(true), reduce ? 0 : START + fillTime(total) + 150);
    return () => { alive = false; clearTimeout(id2); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Después: al marcar, la franja nueva se descubre despacio, como agua; al desmarcar, se vuelve a tapar.
  const sig = fill.map((f) => `${f.habit.id}:${f.share.toFixed(4)}`).join('|');
  useLayoutEffect(() => {
    const now: Record<string, { habit: Habit; share: number }> = {};
    fill.forEach((f) => { now[f.habit.id] = f; });
    const gone = Object.values(prev.current).filter((p) => !now[p.habit.id]);
    prev.current = now;
    const from = shown.current;
    shown.current = total;
    if (!lit || reduce || instant || !WEB_ANIM || Math.abs(from - total) < 1e-4) return;
    if (gone.length) setGhosts((g) => [...g.filter((x) => !now[x.habit.id]), ...gone]);
    const a = reveal(from, total, total > from ? { duration: RISE, easing: 'cubic-bezier(.45,.05,.35,1)' } : { duration: 700, easing: 'cubic-bezier(.4,0,.6,1)' });
    if (gone.length) { const done = () => setGhosts([]); if (a) a.onfinish = done; else done(); }
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kintsugi: las venas de oro se dibujan solas, como un pincel, cuando el bonsái ya está lleno (y al aparecer una nueva)
  const nV = Math.max(0, Math.min(3, vetas));
  const vetasRef = useRef<SVGSVGElement | null>(null);
  const vistas = useRef(0);
  useEffect(() => {
    if (!lit || !vetasRef.current) return;
    const paths = [...vetasRef.current.querySelectorAll('path')] as SVGPathElement[];
    paths.forEach((el) => {
      const i = Number(el.dataset.i);
      if (i < vistas.current || reduce || instant || !WEB_ANIM) { el.style.strokeDashoffset = '0'; return; }
      el.style.strokeDashoffset = '0';
      anim(el, [{ strokeDashoffset: 100 } as any, { strokeDashoffset: 0 } as any], { duration: 1300, delay: (i - vistas.current) * 350 + (el.dataset.r ? 900 : 0), easing: 'cubic-bezier(.5,0,.3,1)', fill: 'backwards' });
    });
    vistas.current = nV;
  }, [lit, nV]); // eslint-disable-line react-hooks/exhaustive-deps

  if (Platform.OS !== 'web') {
    return <Image source={{ uri: './tree.png' }} style={{ width, height, opacity: 0.9 }} resizeMode="contain" />;
  }

  // Al crear la imagen para stories, el bonsái se pinta aparte en un canvas (Safari no lleva las máscaras CSS a la imagen).
  if (instant) return React.createElement('div', { 'data-bonsai': '1', style: { width, height } });

  const url = `url(${mask ?? './tree.png'})`;
  const label = (total >= 0.999 ? 'Bonsái lleno' : `Bonsái lleno hasta ${total < 0.05 ? 'casi nada' : 'una parte'}`) + (nV ? `, con ${nV === 1 ? 'una vena' : `${nV} venas`} de oro` : '');
  const tree = React.createElement(
    'div',
    {
      role: 'img',
      'aria-label': gold ? `${label}, con borde dorado` : label,
      'data-bonsai': '1',
      style: {
        width, height, position: 'relative', background: C.elevado, overflow: 'hidden',
        WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center',
        display: 'flex', flexDirection: 'column-reverse',
      },
    },
    [
      // Franjas desde la maceta hacia arriba, cada una del color de su hábito
      ...fill.map((f) => React.createElement('div', { key: f.habit.id, style: { height: pct(f.share), background: grad(f.habit.color, 90), flex: 'none' } })),
      // Franjas recién desmarcadas: se quedan mientras la tapa baja
      ...ghosts.map((g) => React.createElement('div', { key: `ghost-${g.habit.id}`, style: { height: pct(g.share), background: grad(g.habit.color, 90), flex: 'none' } })),
      // La tapa: cubre lo que aún no se ha llenado
      React.createElement('div', {
        key: 'cover',
        ref: (el: HTMLElement | null) => { cover.current = el; },
        style: { position: 'absolute', left: 0, right: 0, top: 0, height: '100%', background: C.elevado, transform: `translateY(${-total * 100}%)`, willChange: 'transform' },
      }),
      // Kintsugi: venas de oro por encima, recortadas con la silueta
      nV ? React.createElement('svg', {
        key: 'vetas', ref: (el: SVGSVGElement | null) => { vetasRef.current = el; },
        viewBox: `0 0 100 ${VETA_H}`, preserveAspectRatio: 'none',
        style: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' },
      }, VETAS.slice(0, nV).flatMap((d, i) => [
        React.createElement('path', { key: `b${i}`, 'data-i': i, d, pathLength: 100, fill: 'none', stroke: ORO_BRILLO, strokeOpacity: 0.3, strokeWidth: 4.2, strokeLinecap: 'round', strokeLinejoin: 'round', style: { strokeDasharray: 100, strokeDashoffset: lit ? 0 : 100 } }),
        React.createElement('path', { key: `v${i}`, 'data-i': i, d, pathLength: 100, fill: 'none', stroke: ORO, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', style: { strokeDasharray: 100, strokeDashoffset: lit ? 0 : 100 } }),
        React.createElement('path', { key: `r${i}`, 'data-i': i, 'data-r': 1, d: RAMAS[i], pathLength: 100, fill: 'none', stroke: ORO, strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', style: { strokeDasharray: 100, strokeDashoffset: lit ? 0 : 100 } }),
      ])) : null,
    ],
  );
  if (!gold) return tree;
  return React.createElement('div', {
    className: lit ? `tgold${goldLevel(gold)}${reduce ? ' tgold-still' : ''}` : undefined,
    style: { width, height, transition: 'filter 600ms ease', filter: lit ? undefined : 'none' },
  }, tree);
}

// Bonsái de la bienvenida: se llena y se vacía en bucle con los colores de la marca.
export function BonsaiLoop({ width, reduce }: { width: number; reduce?: boolean }) {
  const height = Math.round(width * RATIO);
  const [mask, setMask] = useState<string | null>(maskCache);
  const cover = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    loadMask().then((m) => alive && setMask(m)).catch(() => alive && setMask('./tree.png'));
    const a = reduce ? null : anim(cover.current, [
      { transform: 'translateY(0)' }, { transform: 'translateY(0)', offset: 0.08 },
      { transform: 'translateY(-86%)', offset: 0.42 }, { transform: 'translateY(-86%)', offset: 0.8 },
      { transform: 'translateY(0)', offset: 0.97 }, { transform: 'translateY(0)' },
    ], { duration: 5200, iterations: Infinity, easing: 'cubic-bezier(.45,.05,.35,1)' });
    return () => { alive = false; a?.cancel(); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (Platform.OS !== 'web') return <Image source={{ uri: './tree.png' }} style={{ width, height }} resizeMode="contain" />;
  const url = `url(${mask ?? './tree.png'})`;
  const colors = ['ambar', 'rosa', 'turquesa', 'morado'] as const;
  return React.createElement('div', {
    role: 'img', 'aria-label': 'Bonsái de Tesela llenándose',
    style: {
      width, height, position: 'relative', overflow: 'hidden', background: C.elevado, display: 'flex', flexDirection: 'column-reverse',
      WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain', WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center',
    },
  }, [
    ...colors.map((k, i) => React.createElement('div', { key: k, style: { height: `${[24, 20, 24, 18][i]}%`, background: grad(k, 90), flex: 'none' } })),
    React.createElement('div', { key: 'c', ref: (el: HTMLElement | null) => { cover.current = el; }, style: { position: 'absolute', left: 0, right: 0, top: 0, height: '100%', background: C.elevado, transform: reduce ? 'translateY(-86%)' : 'translateY(0)', willChange: 'transform' } }),
  ]);
}
