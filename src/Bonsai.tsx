// El logo de Tesela como gráfico: se llena desde la maceta con los colores de cada hábito.
import React, { useEffect, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { Habit } from './types';
import { C, grad } from './theme';

const RATIO = 703 / 844;

// La máscara va como data URL para que también salga al guardar la imagen para stories.
let maskCache: string | null = null;
const loadMask = async () => {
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

type Props = { fill: { habit: Habit; share: number }[]; width: number };

export default function Bonsai({ fill, width }: Props) {
  const height = Math.round(width * RATIO);
  const [mask, setMask] = useState<string | null>(maskCache);
  const [grown, setGrown] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    let alive = true;
    loadMask().then((m) => alive && setMask(m)).catch(() => alive && setMask('./tree.png'));
    const id = setTimeout(() => alive && setGrown(true), 60);
    return () => { alive = false; clearTimeout(id); };
  }, []);

  if (Platform.OS !== 'web') {
    return <Image source={{ uri: './tree.png' }} style={{ width, height, opacity: 0.9 }} resizeMode="contain" />;
  }

  const url = `url(${mask ?? './tree.png'})`;
  const total = fill.reduce((a, f) => a + f.share, 0);
  const label = total >= 0.999 ? 'Bonsái lleno' : `Bonsái lleno hasta ${total < 0.05 ? 'casi nada' : 'una parte'}`;
  return React.createElement(
    'div',
    {
      role: 'img',
      'aria-label': label,
      style: {
        width, height, position: 'relative', background: C.elevado,
        WebkitMaskImage: url, maskImage: url, WebkitMaskSize: 'contain', maskSize: 'contain',
        WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat', WebkitMaskPosition: 'center', maskPosition: 'center',
        display: 'flex', flexDirection: 'column-reverse',
      },
    },
    fill.map((f, i) =>
      React.createElement('div', {
        key: f.habit.id,
        style: {
          height: grown ? `${(f.share * 100).toFixed(2)}%` : '0%',
          background: grad(f.habit.color, 90),
          flex: 'none',
          transition: `height 900ms cubic-bezier(.2,.8,.2,1) ${i * 120}ms`,
        },
      }),
    ),
  );
}
