// Metas 2.0: el ritual al empezar una meta (pintar el primer ojo del daruma y, si quieres, escribirte una carta)
// y la carta: escribirla más tarde, o abrirla y contestarle el día que la consigues.
import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { useNav } from '../nav';
import { Enter } from '../motion';
import { Btn, Glow, Input, T } from '../ui';
import { C, F, PALETTE } from '../theme';
import { today } from '../dates';
import { fecha } from '../metas';
import { Daruma, useDaruma } from '../Daruma';
import { SHU } from '../Kakizome';

function Pantalla({ color, onClose, children }: { color: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.negro, overflow: 'hidden' }}>
        <Glow color={color} size={620} style={{ top: -80, left: -140 }} />
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: 64, gap: 16, alignItems: 'center', justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ width: '100%', maxWidth: 420, gap: 16, alignItems: 'center' }}>{children}</View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const Sobre = ({ size = 22, color = C.hueso }: { size?: number; color?: string }) => (
  <View style={{ width: size, height: size * 0.72, borderRadius: 3, borderWidth: 1.6, borderColor: color, overflow: 'hidden', alignItems: 'center' }}>
    <View style={{ width: size * 0.78, height: size * 0.78, borderWidth: 1.6, borderColor: color, transform: [{ rotate: '45deg' }], marginTop: -size * 0.5 }} />
    <View style={{ position: 'absolute', bottom: size * 0.12, width: size * 0.26, height: size * 0.26, borderRadius: 99, backgroundColor: SHU }} />
  </View>
);
export { Sobre };

// Escribir la carta (dentro del ritual o desde la meta)
function EscribirCarta({ name, onGuardar, onSaltar, saltar = 'Ahora no' }: { name: string; onGuardar: (t: string) => void; onSaltar: () => void; saltar?: string }) {
  const [txt, setTxt] = useState('');
  return (
    <Enter dy={14} style={{ alignSelf: 'stretch', gap: 14 }}>
      <Sobre size={34} />
      <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, lineHeight: 31, letterSpacing: -0.9, color: C.hueso }}>Escríbete algo para el día que lo consigas.</T>
      <T v="sec">Se queda cerrada hasta que consigas {name}. Ese día, la abres tú.</T>
      <Input value={txt} onChangeText={setTxt} multiline placeholder="Cuando leas esto…" accessibilityLabel="Tu carta"
        style={{ minHeight: 150, textAlignVertical: 'top', paddingTop: 14, fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 18, lineHeight: 25, color: C.crema }} />
      <Btn title="Cerrar la carta" onPress={() => onGuardar(txt.trim())} disabled={!txt.trim()} />
      <Pressable onPress={onSaltar} accessibilityRole="button" style={{ alignSelf: 'center', padding: 8 }}><T v="small">{saltar}</T></Pressable>
    </Enter>
  );
}

// Al crear una meta: pinta el primer ojo y, si quieres, escríbete una carta
export function RitualMeta({ metaId, onClose }: { metaId: string | null; onClose: () => void }) {
  const { s, updateMeta } = useStore();
  const nav = useNav();
  const m = metaId ? s.metas.find((x) => x.id === metaId) : undefined;
  const [paso, setPaso] = useState<'ojo' | 'carta'>('ojo');
  const d = useDaruma();
  useEffect(() => { if (metaId) setPaso('ojo'); }, [metaId]);
  if (!m) return null;
  const pal = PALETTE[m.color];
  const pinta = () => {
    updateMeta(m.id, { ojos: { ...m.ojos, uno: today() } });
    d.pinta('uno');
    setTimeout(() => setPaso('carta'), 1500);
  };
  const fin = (msg?: string) => { onClose(); if (msg) nav.toast(msg); };
  return (
    <Pantalla color={pal.a} onClose={() => fin()}>
      {paso === 'ojo' ? (
        <>
          <Enter dy={10} style={{ alignItems: 'center', gap: 6 }}>
            <T v="label" style={{ color: pal.a }}>{m.name}</T>
            <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 30, lineHeight: 33, letterSpacing: -1, color: C.hueso, textAlign: 'center' }}>
              {m.ojos?.uno ? 'Primer ojo, pintado.' : 'Pinta el primer ojo.'}
            </T>
          </Enter>
          <Enter delay={120} dy={0} scale={0.85} duration={520}>
            <Daruma color={m.color} size={190} uno={!!m.ojos?.uno} pintaUno={d.pintaUno} tambalea={d.tambalea}
              guia={m.ojos?.uno ? undefined : 'uno'} onOjo={(c) => c === 'uno' && pinta()} onPress={d.wobble} />
          </Enter>
          <Enter delay={260} dy={8} style={{ alignItems: 'center', gap: 4 }}>
            <T v="sec" style={{ textAlign: 'center' }}>En Japón, al empezar una meta se le pinta un ojo al daruma. El otro, el día que la consigues.</T>
            <T v="small" style={{ textAlign: 'center' }}>{m.ojos?.uno ? 'Te mirará con un ojo hasta entonces.' : 'Toca su ojo izquierdo.'}</T>
          </Enter>
          {!m.ojos?.uno ? (
            <Pressable onPress={() => setPaso('carta')} accessibilityRole="button" style={{ padding: 8 }}><T v="small">Ahora no</T></Pressable>
          ) : null}
        </>
      ) : (
        <EscribirCarta name={m.name}
          onGuardar={(t) => { updateMeta(m.id, { carta: { texto: t, at: new Date().toISOString() } }); fin('Carta cerrada. Se abre el día que la consigas.'); }}
          onSaltar={() => fin()} saltar="Sin carta" />
      )}
    </Pantalla>
  );
}

// La carta desde la meta: escribirla si no hay; leerla y contestarla cuando ya se puede
export function CartaMeta({ metaId, onClose }: { metaId: string | null; onClose: () => void }) {
  const { s, updateMeta } = useStore();
  const nav = useNav();
  const m = metaId ? s.metas.find((x) => x.id === metaId) : undefined;
  const [resp, setResp] = useState('');
  const [abierta, setAbierta] = useState(false);
  useEffect(() => { setResp(m?.carta?.respuesta ?? ''); setAbierta(!!m?.carta?.leida); }, [metaId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!m) return null;
  const pal = PALETTE[m.color];
  if (!m.carta) {
    return (
      <Pantalla color={pal.a} onClose={onClose}>
        <EscribirCarta name={m.name} onSaltar={onClose}
          onGuardar={(t) => { updateMeta(m.id, { carta: { texto: t, at: new Date().toISOString() } }); onClose(); nav.toast('Carta cerrada. Se abre el día que la consigas.'); }} />
      </Pantalla>
    );
  }
  const c = m.carta;
  const abrir = () => { setAbierta(true); if (!c.leida) updateMeta(m.id, { carta: { ...c, leida: today() } }); };
  return (
    <Pantalla color={pal.a} onClose={onClose}>
      {!abierta ? (
        <Enter dy={10} style={{ alignItems: 'center', gap: 14 }}>
          <Sobre size={64} />
          <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 28, lineHeight: 31, letterSpacing: -0.9, color: C.hueso, textAlign: 'center' }}>Una carta tuya, del {fecha(c.at.slice(0, 10))}.</T>
          <T v="sec" style={{ textAlign: 'center' }}>Te la escribiste al empezar {m.name}.</T>
          <Btn title="Abrirla" onPress={abrir} style={{ alignSelf: 'stretch' }} />
        </Enter>
      ) : (
        <Enter dy={14} style={{ alignSelf: 'stretch', gap: 14 }}>
          <T v="label" style={{ color: pal.a }}>Del {fecha(c.at.slice(0, 10))}</T>
          <View style={{ borderRadius: 20, padding: 18, backgroundColor: 'rgba(20,20,20,0.92)', borderWidth: 1, borderColor: C.borde }}>
            <T style={{ fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 20, lineHeight: 28, color: C.crema }}>{c.texto}</T>
          </View>
          <T v="small">Contéstale, si quieres. Queda en su historia.</T>
          <Input value={resp} onChangeText={setResp} multiline placeholder="Lo conseguimos…" accessibilityLabel="Tu respuesta"
            style={{ minHeight: 110, textAlignVertical: 'top', paddingTop: 14, fontFamily: F.acento, fontStyle: 'italic', fontWeight: '300', fontSize: 18, lineHeight: 25, color: C.hueso }} />
          <Btn title={resp.trim() ? 'Guardar respuesta' : 'Listo'} onPress={() => {
            if (resp.trim() !== (c.respuesta ?? '')) updateMeta(m.id, { carta: { ...c, leida: c.leida ?? today(), respuesta: resp.trim() || undefined } });
            onClose();
            if (resp.trim()) nav.toast('Respuesta guardada.');
          }} />
        </Enter>
      )}
      <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" style={{ position: Platform.OS === 'web' ? ('fixed' as any) : 'absolute', top: 14, right: 14, width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: C.tarjeta }}>
        <T style={{ fontSize: 24, lineHeight: 26, color: C.texto2 }}>×</T>
      </Pressable>
    </Pantalla>
  );
}
