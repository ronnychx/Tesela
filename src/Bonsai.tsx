// El logo de Tesela como gráfico: se llena desde la maceta con los colores de cada hábito.
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Image, Platform } from 'react-native';
import { Habit } from './types';
import { C, grad } from './theme';
import { EASE, WEB_ANIM, anim } from './motion';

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

type Props = { fill: { habit: Habit; share: number }[]; width: number; instant?: boolean; reduce?: boolean; gold?: number }; // gold: 0–1, cuánto brilla el borde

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

export default function Bonsai({ fill, width, instant, reduce, gold }: Props) {
  const height = Math.round(width * RATIO);
  const [mask, setMask] = useState<string | null>(maskCache);
  const [grown, setGrown] = useState(!!reduce);
  const [lit, setLit] = useState(!!reduce);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    loadMask().then((m) => alive && setMask(m)).catch(() => alive && setMask('./tree.png'));
    injectStyle();
    const id = setTimeout(() => alive && setGrown(true), reduce ? 0 : START);
    // El borde dorado se enciende cuando el bonsái termina de llenarse.
    const sum = fill.reduce((a, f) => a + f.share, 0);
    const id2 = setTimeout(() => alive && setLit(true), reduce ? 0 : START + fillTime(sum) + 150);
    return () => { alive = false; clearTimeout(id); clearTimeout(id2); };
  }, []);

  // Después del primer llenado: al marcar, la franja nueva sube despacio desde abajo, como agua;
  // al desmarcar, se vacía en vez de desaparecer de golpe.
  const els = useRef<Record<string, HTMLElement | null>>({});
  const prev = useRef<Record<string, { habit: Habit; share: number }>>({});
  const [ghosts, setGhosts] = useState<{ habit: Habit; share: number }[]>([]);
  const sig = fill.map((f) => `${f.habit.id}:${f.share.toFixed(4)}`).join('|');
  useLayoutEffect(() => {
    const now: Record<string, { habit: Habit; share: number }> = {};
    fill.forEach((f) => { now[f.habit.id] = f; });
    if (lit && !reduce && !instant && WEB_ANIM) {
      fill.forEach((f) => {
        const before = prev.current[f.habit.id];
        const el = els.current[f.habit.id];
        if (!before) anim(el, [{ height: '0%' }, { height: pct(f.share) }], { duration: RISE, easing: 'cubic-bezier(.45,.05,.35,1)' });
        else if (Math.abs(before.share - f.share) > 1e-4) anim(el, [{ height: pct(before.share) }, { height: pct(f.share) }], { duration: 900, easing: EASE });
      });
      const gone = Object.values(prev.current).filter((p) => !now[p.habit.id]);
      if (gone.length) setGhosts((g) => [...g.filter((x) => !now[x.habit.id]), ...gone]);
    }
    prev.current = now;
  }, [sig, lit]); // eslint-disable-line react-hooks/exhaustive-deps

  if (Platform.OS !== 'web') {
    return <Image source={{ uri: './tree.png' }} style={{ width, height, opacity: 0.9 }} resizeMode="contain" />;
  }

  // Al crear la imagen para stories, el bonsái se pinta aparte en un canvas (Safari no lleva las máscaras CSS a la imagen).
  if (instant) return React.createElement('div', { 'data-bonsai': '1', style: { width, height } });

  const url = `url(${mask ?? './tree.png'})`;
  const total = fill.reduce((a, f) => a + f.share, 0);
  const label = total >= 0.999 ? 'Bonsái lleno' : `Bonsái lleno hasta ${total < 0.05 ? 'casi nada' : 'una parte'}`;
  const tree = React.createElement(
    'div',
    {
      role: 'img',
      'aria-label': gold ? `${label}, con borde dorado` : label,
      'data-bonsai': '1',
      style: {
        width, height, position: 'relative', background: C.elevado,
        WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center',
        display: 'flex', flexDirection: 'column-reverse',
      },
    },
    // Se llena desde la maceta hacia arriba, una franja detrás de otra, como si subiera el agua.
    [...fill.map((f, i) => {
      const T = fillTime(total);
      const before = total ? fill.slice(0, i).reduce((a, x) => a + x.share, 0) / total : 0;
      const last = i === fill.length - 1;
      const dur = total ? (f.share / total) * T : 0;
      return React.createElement('div', {
        key: f.habit.id,
        ref: (el: HTMLElement | null) => { els.current[f.habit.id] = el; },
        style: {
          height: grown || instant ? pct(f.share) : '0%',
          background: grad(f.habit.color, 90),
          flex: 'none',
          // Primer llenado franja a franja (CSS); los cambios posteriores van con anim() arriba.
          transition: instant || reduce || lit ? 'none'
            : `height ${dur}ms ${last ? 'cubic-bezier(.2,.7,.3,1)' : 'linear'} ${Math.round(before * T)}ms`,
        },
      });
    }),
    // Franjas que se vacían al desmarcar
    ...ghosts.map((g) => React.createElement('div', {
      key: `ghost-${g.habit.id}`,
      ref: (el: HTMLElement | null) => {
        if (!el || el.dataset.out) return;
        el.dataset.out = '1';
        const a = anim(el, [{ height: pct(g.share) }, { height: '0%' }], { duration: 700, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
        const done = () => setGhosts((list) => list.filter((x) => x !== g));
        if (a) a.onfinish = done; else done();
      },
      style: { height: '0%', background: grad(g.habit.color, 90), flex: 'none' },
    }))],
  );
  if (!gold) return tree;
  return React.createElement('div', {
    className: lit ? `tgold${goldLevel(gold)}${reduce ? ' tgold-still' : ''}` : undefined,
    style: { width, height, transition: 'filter 600ms ease', filter: lit ? undefined : 'none' },
  }, tree);
}
