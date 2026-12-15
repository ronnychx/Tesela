// La Tesela de una meta conseguida: su historia en frases, lista para compartir en stories.
import React, { useRef, useState } from 'react';
import { Image, Modal, Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { toPng } from 'html-to-image';
import { Enter, useMotion } from '../motion';
import { useStore } from '../store';
import { useNav } from '../nav';
import { BackIcon, Btn, Glow, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { habitsOf, metaStory, storyEnd } from '../metas';
import { composeStory } from '../story';
import { isIOS } from '../web';
import { MESES_CORTO } from '../dates';
import Bonsai from '../Bonsai';
import { fillOf } from './MetaSheets';
import { Daruma } from '../Daruma';

const W = 346, H = 615; // proporción de story 9:16
const mes = (d: string) => `${MESES_CORTO[Number(d.slice(5, 7)) - 1]} ${d.slice(0, 4)}`;

export default function MetaTesela({ id }: { id: string }) {
  const { s } = useStore();
  const nav = useNav();
  const { reduce } = useMotion();
  const { width: winW } = useWindowDimensions();
  const ref = useRef<any>(null);
  const [busy, setBusy] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [img, setImg] = useState<string | null>(null);
  const m = s.metas.find((x) => x.id === id);
  if (!m) return null;
  const habits = habitsOf(s, m);
  const fill = fillOf(habits, m);
  const lines = metaStory(s, m);
  const c = PALETTE[m.color];
  const sc = exporting ? 1 : Math.min(1, (Math.min(winW, 640) - 44) / W);

  const exportImg = async () => {
    if (Platform.OS !== 'web' || !ref.current) return;
    setBusy(true); setExporting(true);
    try {
      await new Promise((r) => setTimeout(r, 80));
      const node = ref.current as unknown as HTMLElement;
      const card = node.getBoundingClientRect();
      const br = (node.querySelector('[data-bonsai]') as HTMLElement | null)?.getBoundingClientRect();
      const bonsai = br ? { x: br.left - card.left, y: br.top - card.top, w: br.width, h: br.height } : null;
      const opts = { pixelRatio: 2.6, cacheBust: true, backgroundColor: C.negro };
      if (isIOS()) await toPng(node, opts).catch(() => null);
      const url = await composeStory(await toPng(node, opts), W, H, bonsai, fill, fill[0]?.habit, 0.6);
      setImg(url);
    } catch { setImg('error'); } finally { setBusy(false); setExporting(false); }
  };
  const share = async () => {
    if (!img || img === 'error') return;
    try {
      const blob = await (await fetch(img)).blob();
      const file = new File([blob], 'tesela.png', { type: 'image/png' });
      const n = navigator as any;
      if (n.canShare && n.canShare({ files: [file] })) await n.share({ files: [file], title: `Mi Tesela de ${m.name}` });
    } catch { /* cancelado */ }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 44, paddingBottom: 130, gap: 14 }}>
        <Pressable onPress={nav.back} accessibilityLabel="Volver" style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}><BackIcon /></Pressable>
        <Enter dy={16} duration={420} style={{ alignItems: 'center' }}>
          <View ref={ref} collapsable={false} style={{ width: W, height: H, backgroundColor: C.negro, borderRadius: 24, overflow: 'hidden', padding: 26, borderWidth: 1, borderColor: C.borde,
            marginLeft: (W * sc - W) / 2, marginRight: (W * sc - W) / 2, marginTop: (H * sc - H) / 2, marginBottom: (H * sc - H) / 2, transform: [{ scale: sc }] }}>
            <Glow color={c.a} size={380} style={{ top: 10, left: -110 }} />
            <Glow color="#f6d065" size={300} style={{ top: 150, right: -130 }} />
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <T v="small" style={{ color: '#b5b3ad' }}>Tu Tesela de</T>
                <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 32, lineHeight: 34, letterSpacing: -1.2, color: C.hueso }}>{m.name}</T>
              </View>
              {m.ojos?.dos ? <Daruma color={m.color} size={44} uno dos /> : null}
            </View>
            <View style={{ alignItems: 'center', marginVertical: 18 }}>
              <Bonsai fill={fill} width={150} instant={exporting} reduce={reduce} gold={0.6} />
            </View>
            <View style={{ gap: 9 }}>
              {lines.map((l, i) => (
                <T key={i} style={{ fontFamily: F.texto, fontSize: 16, lineHeight: 21, color: C.hueso, fontStyle: l.startsWith('«') ? 'italic' : 'normal' }}>{l}</T>
              ))}
              <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 20, lineHeight: 24, color: C.crema }}>{storyEnd(m)}</T>
            </View>
            <View style={{ flex: 1 }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 16, letterSpacing: -0.4, color: C.hueso }}>Tesela</T>
              <T v="small">{mes(m.createdAt)} — {mes(m.closed?.date ?? m.createdAt)}</T>
            </View>
          </View>
        </Enter>
        {Platform.OS === 'web' ? <Btn title={busy ? 'Creando la imagen…' : 'Comparte tu Tesela'} onPress={exportImg} disabled={busy} /> : null}
      </ScrollView>

      <Modal visible={!!img} transparent animationType="fade" onRequestClose={() => setImg(null)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', padding: 22, gap: 14 }}>
          {img === 'error' ? (
            <T v="body" style={{ textAlign: 'center' }}>No se ha podido crear la imagen. Haz una captura de pantalla.</T>
          ) : img ? (
            <>
              <Enter dy={24} scale={0.9} duration={420}><Image source={{ uri: img }} style={{ width: 270, height: 480, borderRadius: 16 }} accessibilityLabel={`Tu Tesela de ${m.name}`} /></Enter>
              <T v="small" style={{ textAlign: 'center' }}>Mantén pulsada la imagen para guardarla, o compártela.</T>
              <Btn title="Compartir" onPress={share} style={{ alignSelf: 'stretch' }} />
            </>
          ) : null}
          <Pressable onPress={() => setImg(null)} style={{ padding: 12 }} accessibilityRole="button"><T v="name" style={{ color: C.texto2 }}>Cerrar</T></Pressable>
        </View>
      </Modal>
    </View>
  );
}
