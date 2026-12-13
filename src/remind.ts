// Recordatorios: «Hoy toca Correr.» a la hora que elijas, solo los días que toca y si aún no está hecho.
// El móvil se suscribe a las notificaciones (web push) y le pasa al servidor la lista de avisos y los días
// en que no hace falta avisar (ya hecho, o semana cumplida). El servidor mira cada 5 minutos.
import { Platform } from 'react-native';
import { State } from './types';
import { addDays, monthKey, monthName, today, weekDays, weekStart } from './dates';
import { dueOn, weekCount, weeklyTarget } from './stats';
import { isStandalone } from './web';
import { SUPABASE_URL } from './supabase';

const VAPID = 'BOsdQohTR4UaQ2ybWAItYf4aequZZKhD-hxSuJ1coeVpciqxRU9dmyko2gqgRGVCiqOcc-CNEQDAcCp-NZ_Aw2U';
const FN = `${SUPABASE_URL}/functions/v1/push`;
const KEY = 'tesela:push';

export const parseHora = (txt: string) => {
  const m = txt.trim().match(/^(\d{1,2})(?:[:.h ](\d{2}))?$/);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2] ?? 0);
  if (h > 23 || mi > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
};

const g = globalThis as any;
const isIOS = () => /iPhone|iPad|iPod/.test(g.navigator?.userAgent ?? '');
export const pushSupported = () => Platform.OS === 'web' && 'serviceWorker' in (g.navigator ?? {}) && 'PushManager' in g && 'Notification' in g;
export type NotifyState = 'granted' | 'denied' | 'default' | 'install' | 'unsupported';
export const notifyState = (): NotifyState => {
  if (Platform.OS !== 'web') return 'unsupported';
  if (isIOS() && !isStandalone()) return 'install'; // en iPhone solo con Tesela en la pantalla de inicio
  if (!pushSupported()) return 'unsupported';
  return g.Notification.permission as NotifyState;
};

const b64 = (s: string) => {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const raw = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
};

async function subscription(create: boolean) {
  const reg = await g.navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub && create) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
  return sub;
}

// Pide permiso (desde un toque del usuario) y se suscribe. Devuelve cómo ha quedado.
export async function askNotify(): Promise<NotifyState> {
  const st = notifyState();
  if (st === 'install' || st === 'unsupported' || st === 'denied') return st;
  try {
    const p = st === 'granted' ? 'granted' : await g.Notification.requestPermission();
    if (p !== 'granted') return p;
    await subscription(true);
    lastSent = ''; // fuerza a mandar la lista
    return 'granted';
  } catch { return 'unsupported'; }
}

// Lo que el servidor necesita: avisos y días en que no hay que avisar (próximos 7 días).
export function reminderPayload(s: State) {
  const t = today();
  const list = s.habits.filter((h) => !h.archived && h.remind).map((h) => {
    const skip: string[] = [];
    for (let i = 0; i < 7; i++) {
      const d = addDays(t, i);
      if (i === 0 && s.marks.some((m) => m.habitId === h.id && m.date === t)) skip.push(d);
      // semana cumplida: el resto de esa semana no se avisa
      if (h.freq.kind === 'weekly' && weekStart(d) === weekStart(t) && weekCount(s.marks, h, t) >= weeklyTarget(h)) skip.push(d);
      // días concretos: solo los días que toca
      if (h.freq.kind === 'days' && !dueOn(h, d)) skip.push(d);
    }
    return { id: h.id, name: h.name, time: h.remind!, skip: [...new Set(skip)], ...(h.freq.kind === 'days' ? { days: h.freq.days } : {}) };
  });
  return { tz: Intl.DateTimeFormat().resolvedOptions().timeZone, reminders: [...list, ...(s.settings.avisos === false ? [] : avisos(s))] };
}

// Avisos de un día concreto (próximas dos semanas): recap del mes y de la semana listos, y fechas de metas.
export function avisos(s: State) {
  const t = today();
  const out: { id: string; date: string; time: string; text: string }[] = [];
  const active = s.habits.some((h) => !h.archived);
  for (let i = 0; i < 14; i++) {
    const d = addDays(t, i);
    const endMonth = addDays(d, 1).slice(0, 7) !== d.slice(0, 7);
    if (active && endMonth) out.push({ id: `mes-${d}`, date: d, time: '20:30', text: `Tu bonsái de ${monthName(monthKey(d))} está listo.` });
    else if (active && weekDays(d)[6] === d) out.push({ id: `semana-${d}`, date: d, time: '19:30', text: 'Tu semana está lista.' });
  }
  s.metas.filter((m) => !m.closed && m.date).forEach((m) => {
    const eve = addDays(m.date!, -1);
    if (eve >= t && eve <= addDays(t, 13)) out.push({ id: `meta-${m.id}-1`, date: eve, time: '10:00', text: `Mañana es ${m.name}.` });
    if (m.date! >= t && m.date! <= addDays(t, 13)) out.push({ id: `meta-${m.id}-0`, date: m.date!, time: '09:00', text: `Hoy es ${m.name}.` });
  });
  return out;
}

let lastSent = (() => { try { return g.localStorage?.getItem(KEY) ?? ''; } catch { return ''; } })();
let timer: any = null;
// Se llama cuando cambia el estado: manda la lista al servidor si ha cambiado (agrupado, 2 s).
export function syncReminders(s: State) {
  if (notifyState() !== 'granted') return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try {
      const payload = reminderPayload(s);
      const sub = await subscription(payload.reminders.length > 0);
      if (!sub) return;
      const body = JSON.stringify({ action: payload.reminders.length ? 'save' : 'delete', sub: sub.toJSON(), ...payload });
      const sig = body.length + ':' + [...body].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
      if (sig === lastSent) return;
      const r = await fetch(FN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (r.ok) { lastSent = sig; try { g.localStorage?.setItem(KEY, sig); } catch { /* */ } }
    } catch { /* sin conexión: ya se mandará */ }
  }, 2000);
}
