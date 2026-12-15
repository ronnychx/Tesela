// Kakizome (書き初め): la primera escritura del año. En Japón, a primeros de enero se escribe con pincel
// un deseo o un propósito. En Tesela: una sola palabra para el año y un trazo de pincel con el dedo que la sella.
// Se puede escribir del 26 de diciembre (para el año que llega) al 7 de enero; si no, desde Perfil cuando quieras.
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { C, F } from './theme';
import { Btn, Chip, Input, T } from './ui';
import { Enter, useMotion } from './motion';
import { Tw } from './tween';
import type { Palabra } from './types';

export const SHU = '#E8452F'; // bermellón: el rojo de los sellos y del daruma

// ¿Toca escribir la palabra? Devuelve el año al que va, o undefined fuera de la ventana.
export function ventanaPalabra(t: string): string | undefined {
  const [y, m, d] = t.split('-').map(Number);
  if (m === 12 && d >= 26) return String(y + 1);
  if (m === 1 && d <= 7) return String(y);
  try { if (/[?&]kakizome\b/.test(location.search)) return String(m === 12 ? y + 1 : y); } catch { /* sin navegador */ }
  return undefined;
}
// El año de la palabra «de ahora»: en diciembre, el que llega; si no, el actual
export const anioPalabra = (t: string) => (t.slice(5, 7) === '12' ? String(Number(t.slice(0, 4)) + 1) : t.slice(0, 4));

export const SUGERENCIAS = ['Constancia', 'Calma', 'Valentía', 'Salud', 'Presencia', 'Disfrutar', 'Paciencia', 'Foco'];

// ── El trazo ────────────────────────────────────────────────────────────────
// Pinta un trazo de pincel: más grueso donde el dedo fue despacio, más fino donde fue rápido,
// apoyado al empezar y afilado al levantar (como el «harai» de la caligrafía).
export function pintaTrazo(ctx: CanvasRenderingContext2D, flat: number[], bx: number, by: number, bw: number, bh: number, color = SHU) {
  const n = Math.floor(flat.length / 2);
  if (n < 2) return;
  const P: [number, number][] = [];
  for (let i = 0; i < n; i++) P.push([bx + (flat[2 * i] / 1000) * bw, by + (flat[2 * i + 1] / 1000) * bh]);
  const d = P.map((p, i) => (i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0));
  const mean = d.slice(1).reduce((a, b) => a + b, 0) / (n - 1) || 1;
  const B = bh * 0.075;
  const W: number[] = [];
  let w = B;
  for (let i = 0; i < n; i++) {
    const target = B * Math.max(0.35, Math.min(1.35, 1.35 - 0.55 * (d[i] / mean)));
    w = i ? w * 0.72 + target * 0.28 : target * 1.1;
    const t = i / (n - 1);
    const start = 0.8 + 0.2 * Math.min(1, t / 0.06);
    const end = 0.08 + 0.92 * Math.pow(Math.min(1, (1 - t) / 0.3), 0.8);
    W.push(w * start * end);
  }
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  // gota de tinta al apoyar
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.arc(P[0][0], P[0][1], W[0] * 0.55, 0, Math.PI * 2);
  ctx.fill();
  // pasada principal y dos más finas a los lados: borde de pincel seco
  for (const pass of [{ off: 0, a: 0.95, k: 1 }, { off: 0.28, a: 0.32, k: 0.5 }, { off: -0.28, a: 0.32, k: 0.5 }]) {
    ctx.globalAlpha = pass.a;
    for (let i = 1; i < n; i++) {
      const p0 = i === 1 ? P[0] : mid(P[i - 1], P[i]);
      const p2 = i < n - 1 ? mid(P[i], P[i + 1]) : P[i];
      const dx = P[i][0] - P[i - 1][0], dy = P[i][1] - P[i - 1][1];
      const len = Math.hypot(dx, dy) || 1;
      const ox = (-dy / len) * W[i] * pass.off, oy = (dx / len) * W[i] * pass.off;
      ctx.lineWidth = Math.max(0.6, W[i] * pass.k);
      ctx.beginPath();
      ctx.moveTo(p0[0] + ox, p0[1] + oy);
      ctx.quadraticCurveTo(P[i][0] + ox, P[i][1] + oy, p2[0] + ox, p2[1] + oy);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Lienzo de la web dentro de una View (en móvil nativo no hay trazo: solo la palabra)
function useCanvas(w: number, h: number) {
  const host = useRef<any>(null);
  const cv = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !host.current || !w || !h) return;
    const el = document.createElement('canvas');
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
    Object.assign(el.style, { position: 'absolute', left: '0', top: '0', width: `${w}px`, height: `${h}px`, touchAction: 'none' });
    el.getContext('2d')!.scale(dpr, dpr);
    (host.current as HTMLElement).appendChild(el);
    cv.current = el;
    return () => { el.remove(); cv.current = null; };
  }, [w, h]);
  return { host, cv };
}

// La palabra con su trazo y el sello del año: lo que se guarda, se ve en Perfil y se comparte
export function PalabraArte({ p, year, width, sello = true }: { p: Palabra; year: string; width: number; sello?: boolean }) {
  const h = Math.round(width * 0.6);
  const { host, cv } = useCanvas(width, h);
  useEffect(() => {
    const c = cv.current?.getContext('2d');
    if (!c) return;
    c.clearRect(0, 0, width, h);
    if (p.trazo) pintaTrazo(c, p.trazo, 0, 0, width, h);
  });
  return (
    <View style={{ width, height: h }} accessibilityRole="image" accessibilityLabel={`Tu palabra de ${year}: ${p.w}`}>
      <View ref={host} style={{ position: 'absolute', left: 0, top: 0, width, height: h }} pointerEvents="none" />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: width * 0.08 }} pointerEvents="none">
        <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontWeight: '800', fontSize: width * 0.15, lineHeight: width * 0.19, letterSpacing: -1, color: C.hueso }}>{p.w}</T>
      </View>
      {sello ? <Sello year={year} size={width * 0.13} style={{ position: 'absolute', right: width * 0.04, bottom: width * 0.03 }} /> : null}
    </View>
  );
}

export function Sello({ year, size, style }: { year: string; size: number; style?: any }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size * 0.14, backgroundColor: SHU, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-5deg' }] }, style]}>
      <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: size * 0.3, letterSpacing: -0.5, color: C.hueso }}>{year}</T>
    </View>
  );
}

// Donde se dibuja: el dedo deja tinta mientras se mueve; al levantarlo, el trazo queda
function Lienzo({ word, width, trazo, onTrazo }: { word: string; width: number; trazo?: number[]; onTrazo: (t: number[]) => void }) {
  const h = Math.round(width * 0.6);
  const { host, cv } = useCanvas(width, h);
  const pts = useRef<number[]>([]);
  useEffect(() => {
    const el = cv.current;
    if (!el) return;
    const ctx = el.getContext('2d')!;
    const draw = (flat: number[]) => { ctx.clearRect(0, 0, width, h); pintaTrazo(ctx, flat, 0, 0, width, h); };
    if (trazo) draw(trazo); else ctx.clearRect(0, 0, width, h);
    let drawing = false, raf = 0;
    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return [Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 1000)];
    };
    const down = (e: PointerEvent) => {
      if (trazo) return; // ya hay trazo: «Otra vez» para repetir
      drawing = true; el.setPointerCapture?.(e.pointerId); pts.current = at(e); e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      if (!drawing) return;
      const evs = (e as any).getCoalescedEvents?.() ?? [e];
      for (const ev of evs) pts.current.push(...at(ev));
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(pts.current); });
    };
    const up = () => {
      if (!drawing) return;
      drawing = false;
      let f = pts.current;
      if (f.length < 8) { pts.current = []; ctx.clearRect(0, 0, width, h); return; } // un toque no es un trazo
      // como mucho 200 puntos (para guardar poco), quitando por igual
      const n = f.length / 2;
      if (n > 200) { const k = n / 200; const g: number[] = []; for (let i = 0; i < 200; i++) { const j = Math.min(n - 1, Math.round(i * k)); g.push(f[2 * j], f[2 * j + 1]); } f = g; }
      draw(f);
      onTrazo(f);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
      cancelAnimationFrame(raf);
    };
  }, [cv.current, trazo, width, h]);
  return (
    <View style={{ width, height: h, borderRadius: 20, borderWidth: 1, borderColor: trazo ? 'transparent' : C.borde, borderStyle: 'dashed' }}>
      <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: width * 0.08 }} pointerEvents="none">
        <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: F.display, fontWeight: '800', fontSize: width * 0.15, lineHeight: width * 0.19, letterSpacing: -1, color: C.hueso }}>{word}</T>
      </View>
      <View ref={host} style={{ position: 'absolute', left: 0, top: 0, width, height: h, opacity: 0.92 }} accessibilityLabel="Lienzo: dibuja un trazo con el dedo" />
    </View>
  );
}

// ── La pantalla ─────────────────────────────────────────────────────────────
type Paso = 'palabra' | 'trazo' | 'sello';
export function Kakizome({ visible, year, actual, onSave, onClose, onShare }: {
  visible: boolean; year: string; actual?: Palabra;
  onSave: (p: Palabra) => void; onClose: () => void; onShare: (p: Palabra) => void;
}) {
  const { reduce } = useMotion();
  const [paso, setPaso] = useState<Paso>('palabra');
  const [word, setWord] = useState('');
  const [trazo, setTrazo] = useState<number[] | undefined>();
  const [hecha, setHecha] = useState<Palabra | undefined>();
  const width = Math.min(340, (typeof window !== 'undefined' ? window.innerWidth : 390) - 44);
  const stamp = useRef(new Animated.Value(0)).current;
  const [selloAnim, setSelloAnim] = useState(0); // >0: el sello se acaba de poner y entra con su golpe

  useEffect(() => {
    if (!visible) return;
    setPaso(actual ? 'sello' : 'palabra'); setWord(actual?.w ?? ''); setTrazo(undefined); setHecha(actual);
    stamp.setValue(actual ? 1 : 0); setSelloAnim(0);
  }, [visible]);

  const limpia = (x: string) => x.trim().replace(/\s+/g, ' ').replace(/[.!¡¿?]+/g, '').slice(0, 24);
  const w = limpia(word);
  const cap = w ? w.charAt(0).toUpperCase() + w.slice(1) : '';

  const guardar = () => {
    const p: Palabra = { w: cap, at: new Date().toISOString(), ...(trazo ? { trazo } : {}) };
    onSave(p); setHecha(p); setPaso('sello');
    stamp.setValue(0);
    setSelloAnim((k) => k + 1);
    if (reduce) stamp.setValue(1);
    else Animated.timing(stamp, { toValue: 1, duration: 560, delay: 250, easing: Easing.out(Easing.back(2.2)), useNativeDriver: Platform.OS !== 'web' }).start();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: C.negro }}>
        <View style={{ position: 'absolute', left: '50%', top: '42%', width: 520, height: 520, marginLeft: -260, marginTop: -260, borderRadius: 999, backgroundColor: SHU, opacity: 0.1, ...(Platform.OS === 'web' ? { filter: 'blur(90px)' } as any : {}) }} pointerEvents="none" />
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 22, paddingTop: 56, gap: 18, justifyContent: 'center', alignItems: 'center' }} keyboardShouldPersistTaps="handled">
          {paso === 'palabra' ? (
            <Enter dy={14} style={{ width: '100%', maxWidth: 400, gap: 16 }}>
              <T v="small" style={{ color: SHU, letterSpacing: 1.6, fontWeight: '700' }}>KAKIZOME · {year}</T>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 32, letterSpacing: -1, color: C.hueso }}>Tu palabra de {year}.</T>
              <T v="sec">En Japón, la primera escritura del año se hace a pincel. Una sola palabra, la que quieres que te acompañe todo el año.</T>
              <Input value={word} onChangeText={setWord} placeholder="Escríbela" maxLength={24} autoFocus accessibilityLabel="Tu palabra del año"
                onSubmitEditing={() => w && setPaso('trazo')} style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26 }} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {SUGERENCIAS.map((x) => <Chip key={x} label={x} active={cap === x} onPress={() => setWord(x)} />)}
              </View>
              <Btn title="Siguiente" onPress={() => setPaso(Platform.OS === 'web' ? 'trazo' : 'sello')} disabled={!w} />
            </Enter>
          ) : paso === 'trazo' ? (
            <Enter dy={14} style={{ width: '100%', maxWidth: 400, gap: 16, alignItems: 'center' }}>
              <T style={{ fontFamily: F.display, fontWeight: '800', fontSize: 26, letterSpacing: -0.8, color: C.hueso, alignSelf: 'flex-start' }}>Séllala con un trazo.</T>
              <T v="sec" style={{ alignSelf: 'flex-start' }}>Un círculo, una línea, lo que te salga. De una vez, sin pensarlo mucho.</T>
              <Lienzo word={cap} width={width} trazo={trazo} onTrazo={setTrazo} />
              <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
                <Btn title="Otra vez" kind="secondary" onPress={() => setTrazo(undefined)} disabled={!trazo} style={{ flex: 1 }} />
                <Btn title="Guardar" onPress={guardar} disabled={!trazo} style={{ flex: 1 }} />
              </View>
              <Pressable onPress={guardar} accessibilityRole="button" style={{ padding: 8 }}>
                <T v="small">Sin trazo, solo la palabra</T>
              </Pressable>
            </Enter>
          ) : hecha ? (
            <View style={{ width: '100%', maxWidth: 400, gap: 18, alignItems: 'center' }}>
              <Enter dy={10}><T v="small" style={{ color: SHU, letterSpacing: 1.6, fontWeight: '700' }}>TU PALABRA DE {year}</T></Enter>
              <View>
                <PalabraArte p={hecha} year={year} width={width} sello={false} />
                {selloAnim && !reduce ? (
                  <Tw key={selloAnim} v={stamp} spec={{ o: [[0, 0.35, 1], [0, 1, 1]], s: [[0, 0.7, 1], [1.9, 0.92, 1]] }} duration={560} delay={250}
                    easing="cubic-bezier(0.34, 1.4, 0.64, 1)" style={{ position: 'absolute', right: width * 0.04, bottom: width * 0.03 }}>
                    <Sello year={year} size={width * 0.13} />
                  </Tw>
                ) : (
                  <Sello year={year} size={width * 0.13} style={{ position: 'absolute', right: width * 0.04, bottom: width * 0.03 }} />
                )}
              </View>
              <Enter delay={500} dy={8}><T v="sec" style={{ textAlign: 'center' }}>Te acompaña todo el año. La tienes en Perfil.</T></Enter>
              <Btn title="Compartir" onPress={() => onShare(hecha)} style={{ alignSelf: 'stretch' }} />
              {ventanaPalabra(new Date().toISOString().slice(0, 10)) ? (
                <Pressable onPress={() => { setPaso('palabra'); setTrazo(undefined); }} accessibilityRole="button" style={{ padding: 6 }}>
                  <T v="small">Escribirla de nuevo</T>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </ScrollView>
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Cerrar" hitSlop={8}
          style={{ position: 'absolute', top: 14, right: 14, width: 44, height: 44, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: C.tarjeta }}>
          <T style={{ fontSize: 24, lineHeight: 26, color: C.texto2 }}>×</T>
        </Pressable>
      </View>
    </Modal>
  );
}

// Imagen para stories (1080 × 1920): la palabra, su trazo y el sello, sobre negro
export async function composePalabra(p: Palabra, year: string): Promise<string> {
  try { await (document as any).fonts?.ready; } catch { /* sin fuentes */ }
  const W = 1080, H = 1920;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = C.negro; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, 960, 0, W / 2, 960, 760);
  g.addColorStop(0, SHU + '30'); g.addColorStop(1, SHU + '00');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const bw = 920, bh = bw * 0.6, bx = (W - bw) / 2, by = 960 - bh / 2;
  if (p.trazo) pintaTrazo(ctx, p.trazo, bx, by, bw, bh);
  ctx.fillStyle = C.hueso;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let fs = bw * 0.15;
  ctx.font = `800 ${fs}px ${F.display}`;
  while (ctx.measureText(p.w).width > bw * 0.84 && fs > 40) { fs -= 4; ctx.font = `800 ${fs}px ${F.display}`; }
  ctx.fillText(p.w, W / 2, 960);
  // sello
  const s = bw * 0.13;
  ctx.save();
  ctx.translate(bx + bw - bw * 0.04 - s / 2, by + bh - bw * 0.03 - s / 2);
  ctx.rotate(-5 * Math.PI / 180);
  ctx.fillStyle = SHU;
  const r = s * 0.14;
  ctx.beginPath();
  ctx.moveTo(-s / 2 + r, -s / 2); ctx.arcTo(s / 2, -s / 2, s / 2, s / 2, r); ctx.arcTo(s / 2, s / 2, -s / 2, s / 2, r);
  ctx.arcTo(-s / 2, s / 2, -s / 2, -s / 2, r); ctx.arcTo(-s / 2, -s / 2, s / 2, -s / 2, r); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.hueso; ctx.font = `800 ${s * 0.3}px ${F.display}`;
  ctx.fillText(year, 0, 2);
  ctx.restore();
  ctx.fillStyle = 'rgba(244,242,236,0.55)';
  ctx.font = `500 40px ${F.texto}`;
  ctx.fillText(`Mi palabra de ${year}`, W / 2, by - 90);
  ctx.fillStyle = 'rgba(244,242,236,0.85)';
  ctx.font = `800 46px ${F.display}`;
  ctx.fillText('Tesela', W / 2, 1600);
  return cv.toDataURL('image/png');
}

// Compartir (o descargar en el ordenador) la imagen de la palabra
export async function compartePalabra(p: Palabra, year: string) {
  const url = await composePalabra(p, year);
  const blob = await (await fetch(url)).blob();
  const file = new File([blob], `palabra-${year}.png`, { type: 'image/png' });
  const n = navigator as any;
  if (n.canShare && n.canShare({ files: [file] })) { try { await n.share({ files: [file], title: `Mi palabra de ${year}` }); } catch { /* cancelado */ } }
  else { const a = document.createElement('a'); a.href = url; a.download = file.name; a.click(); }
}
