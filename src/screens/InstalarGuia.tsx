// Guía para añadir Tesela a la pantalla de inicio. Detecta el móvil y el navegador:
// en Android lanza el aviso del propio móvil; en iPhone (Apple no deja hacerlo desde un botón)
// una flecha señala el botón real del navegador y los pasos se marcan aquí.
import React, { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C, F } from '../theme';
import { Btn, T } from '../ui';
import { EASE, Enter, anim, useMotion } from '../motion';
import { Browser, browserKind, canPromptInstall, openInBrowser, promptInstall } from '../web';

const GOLD = '#f6d065';

const ShareIco = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24"><Path d="M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" stroke={C.hueso} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
);
const DotsH = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24"><Circle cx={5} cy={12} r={2} fill={C.hueso} /><Circle cx={12} cy={12} r={2} fill={C.hueso} /><Circle cx={19} cy={12} r={2} fill={C.hueso} /></Svg>
);
const DotsV = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24"><Circle cx={12} cy={5} r={2} fill={C.hueso} /><Circle cx={12} cy={12} r={2} fill={C.hueso} /><Circle cx={12} cy={19} r={2} fill={C.hueso} /></Svg>
);
const PlusBox = () => (
  <Svg width={18} height={18} viewBox="0 0 24 24"><Rect x={4} y={4} width={16} height={16} rx={4} stroke={C.hueso} strokeWidth={2} fill="none" /><Path d="M12 8v8M8 12h8" stroke={C.hueso} strokeWidth={2} strokeLinecap="round" /></Svg>
);
const Glyph = ({ children }: { children: React.ReactNode }) => (
  <View style={{ width: 26, height: 26, borderRadius: 7, backgroundColor: '#2a2a2a', alignItems: 'center', justifyContent: 'center', marginHorizontal: 3 }}>{children}</View>
);

type Step = React.ReactNode;
const steps = (k: Browser): Step[] => {
  const line = (...parts: React.ReactNode[]) => <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', flex: 1 }}>{parts.map((p, i) => (typeof p === 'string' ? <T key={i} v="body" style={{ fontSize: 15 }}>{p}</T> : <React.Fragment key={i}>{p}</React.Fragment>))}</View>;
  switch (k) {
    case 'ios26': return [line('Toca', <Glyph><DotsH /></Glyph>, 'abajo a la derecha'), line('Toca', <Glyph><ShareIco /></Glyph>, 'Compartir'), line('Baja y toca', <Glyph><PlusBox /></Glyph>, '«Añadir a pantalla de inicio»')];
    case 'ios': return [line('Toca', <Glyph><ShareIco /></Glyph>, 'Compartir, abajo'), line('Baja y toca', <Glyph><PlusBox /></Glyph>, '«Añadir a pantalla de inicio»'), line('Toca «Añadir»')];
    case 'iosc': return [line('Toca', <Glyph><ShareIco /></Glyph>, 'arriba, junto a la dirección'), line('Baja y toca', <Glyph><PlusBox /></Glyph>, '«Añadir a pantalla de inicio»'), line('Si no aparece, ábrela en Safari y repite')];
    case 'inapp-ios': return [line('Toca', <Glyph><DotsH /></Glyph>, 'arriba a la derecha'), line('Toca «Abrir en el navegador»'), line('Allí, vuelve a tocar «Añadir»')];
    case 'inapp-and': return [line('Toca', <Glyph><DotsV /></Glyph>, 'arriba a la derecha'), line('Toca «Abrir en Chrome»'), line('Allí, un toque en «Añadir»')];
    default: return [line('Abre el menú del navegador', <Glyph><DotsV /></Glyph>), line('Toca «Instalar aplicación» o «Añadir a pantalla de inicio»')];
  }
};

// Flecha que rebota hacia el botón del navegador (fuera de la página: arriba o abajo de la pantalla)
function Arrow({ k }: { k: Browser }) {
  const { reduce } = useMotion();
  const ref = useRef<any>(null);
  const down = k === 'ios26' || k === 'ios';
  useEffect(() => {
    if (reduce) return;
    const a = anim(ref.current, [{ transform: 'translateY(0)' }, { transform: `translateY(${down ? 9 : -9}px)` }, { transform: 'translateY(0)' }], { duration: 1000, iterations: Infinity, easing: EASE });
    return () => a?.cancel();
  }, [down, reduce]);
  if (!['ios26', 'ios', 'iosc', 'inapp-ios', 'inapp-and'].includes(k)) return null;
  const pos = k === 'ios26' ? { right: 12, bottom: 4 } : k === 'ios' ? { left: '50%', marginLeft: -20, bottom: 4 } : k === 'iosc' ? { right: 56, top: 2 } : { right: 8, top: 2 };
  return (
    <View ref={ref} pointerEvents="none" style={[{ position: 'absolute', width: 40, height: 40 }, pos as any]}>
      <Svg width={40} height={40} viewBox="0 0 24 24">
        <Path d={down ? 'M12 4v15M6 13l6 6 6-6' : 'M12 20V5M6 11l6-6 6 6'} stroke={GOLD} strokeWidth={2.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

export default function InstalarGuia({ visible, onClose, onInstalled }: { visible: boolean; onClose: () => void; onInstalled: () => void }) {
  const k = browserKind();
  // Android con botón: directamente el aviso del móvil, sin guía.
  useEffect(() => {
    if (!visible || k !== 'and' || !canPromptInstall()) return;
    promptInstall().then((ok) => { if (ok) onInstalled(); onClose(); });
  }, [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!visible || (k === 'and' && canPromptInstall())) return null;

  const list = steps(k);
  const inapp = k === 'inapp-ios' || k === 'inapp-and';
  const top = k === 'iosc' || inapp || k === 'and' || k === 'andmanual';
  const title = k === 'desktop' ? 'Ábrela en tu móvil' : inapp ? 'Ábrela en tu navegador' : `Añádela en ${list.length} toques`;

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.62)' }]} onPress={onClose} accessibilityLabel="Cerrar" />
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { paddingHorizontal: 14, justifyContent: top ? 'flex-start' : 'flex-start', paddingTop: top ? 120 : 18 }]}>
        <Enter dy={14} duration={380} style={{ alignSelf: 'center', width: '100%', maxWidth: 440 }}>
          <View accessibilityRole="none" style={{ backgroundColor: '#1a1a1a', borderWidth: 1, borderColor: '#333', borderRadius: 22, padding: 18, gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <T style={{ flex: 1, fontFamily: F.display, fontWeight: '800', fontSize: 20, letterSpacing: -0.4, color: C.hueso }}>{title}</T>
              <Pressable onPress={onClose} accessibilityLabel="Cerrar" hitSlop={10}><T v="sec" style={{ fontSize: 16 }}>✕</T></Pressable>
            </View>
            {k === 'desktop' ? (
              <T v="sec">Desde el ordenador no hace falta. Abre tesela-omega.vercel.app en tu móvil y añádela allí.</T>
            ) : list.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: i === 0 ? GOLD : '#2a2a2a', alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 12, color: i === 0 ? '#2a1f05' : C.hueso }}>{i + 1}</T>
                </View>
                {s}
              </View>
            ))}
            {inapp ? <Btn title={k === 'inapp-ios' ? 'Abrir en Safari' : 'Abrir en Chrome'} onPress={() => openInBrowser(k)} style={{ marginTop: 4 }} /> : null}
            {k === 'ios26' || k === 'ios' || k === 'iosc' ? <T v="small">Después, ábrela desde su icono: se verá a pantalla completa y cuidará mejor tus datos.</T> : null}
          </View>
        </Enter>
      </View>
      <Arrow k={k} />
    </Modal>
  );
}
