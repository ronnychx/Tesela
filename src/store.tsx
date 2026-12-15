import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Goal, Habit, Mark, Meta, Settings, State } from './types';
import { toneOf } from './theme';
import { DEFAULT_SETTINGS, emptyState, goalsToMetas, normalize } from './state';
import * as cloud from './cloud';
export { DEFAULT_SETTINGS, emptyState, normalize };
import { addDays, monthKey, setWeekStartPref, today, weekday } from './dates';

const KEY = 'tesela:v1';

const uid = () => Math.random().toString(36).slice(2, 10);

// Pseudoaleatorio estable para que los datos de ejemplo no cambien en cada carga.
const rng = (seed: number) => () => {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
};

export const makeDemo = (): State => {
  const t = today();
  const start = addDays(t, -70);
  const habits: Habit[] = [
    { id: 'gym', name: 'Gym', color: 'ambar', freq: { kind: 'weekly', times: 3 }, createdAt: start },
    {
      id: 'run', name: 'Running', color: 'azul', freq: { kind: 'weekly', times: 3 }, unit: 'km', createdAt: start,
      shared: { since: addDays(t, -40), members: [{ name: 'Marta', marks: [] }, { name: 'Leo', marks: [] }] },
    },
    { id: 'leer', name: 'Leer', color: 'rosa', freq: { kind: 'daily' }, unit: 'páginas', createdAt: start },
    { id: 'med', name: 'Meditar', color: 'turquesa', freq: { kind: 'daily' }, createdAt: addDays(t, -30) },
  ];
  const r = rng(7);
  const marks: Mark[] = [];
  for (let i = 70; i >= 1; i--) {
    const d = addDays(t, -i);
    const wd = weekday(d);
    if ([0, 2, 4].includes(wd) && r() > 0.15) marks.push({ habitId: 'gym', date: d });
    if ([1, 3, 5].includes(wd) && r() > 0.25) marks.push({ habitId: 'run', date: d, value: Math.round((4 + r() * 4) * 10) / 10 });
    if (r() > 0.3) marks.push({ habitId: 'leer', date: d, value: Math.round(15 + r() * 25) });
    if (d >= addDays(t, -30) && r() > 0.35) marks.push({ habitId: 'med', date: d });
  }
  marks.push({ habitId: 'gym', date: t });
  marks.push({ habitId: 'med', date: t });
  const run = habits[1].shared!;
  for (let i = 40; i >= 0; i--) {
    const d = addDays(t, -i);
    const wd = weekday(d);
    if ([0, 2, 5].includes(wd) && r() > 0.2) run.members[0].marks.push(d);
    if ([1, 4].includes(wd) && r() > 0.3) run.members[1].marks.push(d);
  }
  if (!run.members[0].marks.includes(t)) run.members[0].marks.push(t);

  const goals: Goal[] = [
    { id: 'libros', name: 'Leer 3 libros', color: 'rosa', period: 'month', target: 3, unit: 'libros', createdAt: start },
    { id: 'hyrox', name: 'Hyrox', color: 'morado', period: 'deadline', deadline: addDays(t, 94), createdAt: addDays(t, -60) },
    { id: 'posts', name: 'Publicar 3 posts', color: 'fucsia', period: 'week', target: 3, unit: 'posts', createdAt: start },
  ];
  const mk = monthKey(t);
  const entries = [
    { goalId: 'libros', date: `${mk}-01` > t ? t : `${mk}-01`, amount: 1 },
    { goalId: 'posts', date: t, amount: 1 },
  ];
  return goalsToMetas({
    v: 1, name: 'Alex', habits, marks, metas: [], goals, entries, demo: true, settings: { ...DEFAULT_SETTINGS }, onboarded: true,
    priorities: [{ date: t, text: 'Enviar el presupuesto a la gestoría', done: false }],
  });
};

// Valida una copia importada: tiene que parecer datos de Tesela.
export const parseBackup = (text: string): State | null => {
  try {
    const raw = JSON.parse(text);
    const data = raw?.app === 'tesela' ? raw.data : raw;
    if (!data || !Array.isArray(data.habits) || !Array.isArray(data.marks)) return null;
    return { ...normalize(data), demo: false, onboarded: true };
  } catch {
    return null;
  }
};
export const makeBackup = (s: State) => JSON.stringify({ app: 'tesela', version: 1, exportedAt: new Date().toISOString(), data: s });

// Quita lo que venía de ejemplo y conserva lo que haya creado la persona.
const DEMO_HABITS = ['gym', 'run', 'leer', 'med'];
const DEMO_GOALS = ['libros', 'hyrox', 'posts'];
const DEMO_PRIORITY = 'Enviar el presupuesto a la gestoría';
export const stripDemo = (st: State): State => ({
  ...st,
  demo: false,
  name: st.name === 'Alex' ? '' : st.name,
  habits: st.habits.filter((h) => !DEMO_HABITS.includes(h.id)),
  marks: st.marks.filter((m) => !DEMO_HABITS.includes(m.habitId)),
  goals: st.goals.filter((g) => !DEMO_GOALS.includes(g.id)),
  metas: st.metas.filter((m) => !DEMO_GOALS.includes(m.id)),
  entries: st.entries.filter((e) => !DEMO_GOALS.includes(e.goalId)),
  priorities: st.priorities.filter((p) => p.text !== DEMO_PRIORITY),
});

type Ctx = {
  s: State;
  ready: boolean;
  set: (fn: (s: State) => State) => void;
  toggleMark: (habitId: string, date?: string) => boolean; // devuelve si queda marcado
  saveMark: (habitId: string, date: string, value?: number, note?: string, unit?: string, min?: boolean) => void; // min: hecho en su versión mínima
  setPriority: (text: string) => void;
  togglePriority: () => void;
  addHabit: (h: Omit<Habit, 'id' | 'createdAt'>) => string;
  addMeta: (m: Omit<Meta, 'id' | 'createdAt'>, habitIds: string[], fresh?: Omit<Habit, 'id' | 'createdAt' | 'color'>[]) => string;
  updateMeta: (id: string, patch: Partial<Omit<Meta, 'id' | 'createdAt'>>) => void;
  linkHabit: (habitId: string, metaId: string | null) => void;
  closeMeta: (id: string, how: 'done' | 'left') => void;
  reopenMeta: (id: string) => void;
  updateHabit: (id: string, patch: Partial<Omit<Habit, 'id' | 'createdAt'>>) => void;
  remove: (kind: 'habit' | 'meta', id: string) => void;
  reset: (demo: boolean) => void;
  setSettings: (p: Partial<Settings>) => void;
  replaceAll: (st: State) => void;
};

const StoreCtx = createContext<Ctx | null>(null);

// Los hábitos de una meta llevan tonos de su color, en el orden en que se unieron: el de la meta, claro, intenso…
export const retone = (st: State): State => {
  const byMeta = new Map(st.metas.map((m) => [m.id, m]));
  const n = new Map<string, number>();
  let changed = false;
  const habits = st.habits.map((h) => {
    const m = h.metaId ? byMeta.get(h.metaId) : undefined;
    if (!m) return h;
    const i = n.get(m.id) ?? 0;
    n.set(m.id, i + 1);
    const color = toneOf(m.color, i);
    if (color === h.color) return h;
    changed = true;
    return { ...h, color };
  });
  return changed ? { ...st, habits } : st;
};

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [s, setS] = useState<State>(() => emptyState());
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);
  const sRef = useRef(s);
  sRef.current = s;
  const fromCloud = useRef(false); // el próximo cambio viene de fuera (carga o nube): no cuenta como cambio local

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          try { const st = normalize(JSON.parse(raw)); fromCloud.current = !st.demo; setS(st.demo ? stripDemo(st) : st); } catch { /* datos dañados: se empieza en vacío */ }
        }
      })
      .catch(() => {})
      .finally(() => { loaded.current = true; setReady(true); });
    // Pide al navegador que no borre los datos aunque falte espacio.
    try { (globalThis as any).navigator?.storage?.persist?.().catch?.(() => {}); } catch { /* sin soporte */ }
  }, []);

  setWeekStartPref(s.settings.weekStart);

  // Guardado en el dispositivo: se agrupan los cambios seguidos (marcar tres hábitos = una escritura)
  // y se guarda al momento si la app se cierra o pasa a segundo plano.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flush = useRef(() => {});
  flush.current = () => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    else return;
    AsyncStorage.setItem(KEY, JSON.stringify(sRef.current)).catch(() => {});
  };
  useEffect(() => {
    if (!loaded.current) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => flush.current(), 350);
    if (fromCloud.current) { fromCloud.current = false; return; }
    cloud.markDirty();
  }, [s]);
  useEffect(() => {
    const doc = (globalThis as any).document;
    if (!doc) return;
    const onHide = () => { if (doc.visibilityState === 'hidden') flush.current(); };
    const now = () => flush.current();
    doc.addEventListener('visibilitychange', onHide);
    (globalThis as any).addEventListener?.('pagehide', now);
    return () => { doc.removeEventListener('visibilitychange', onHide); (globalThis as any).removeEventListener?.('pagehide', now); };
  }, []);

  // Cambio de día con la app abierta (o al volver a ella al día siguiente): todo se vuelve a pintar con la fecha nueva.
  const [day, setDay] = useState(today());
  useEffect(() => {
    const check = () => setDay((d) => (d === today() ? d : today()));
    const id = setInterval(check, 30000);
    const doc = (globalThis as any).document;
    const vis = () => { if (doc?.visibilityState === 'visible') check(); };
    doc?.addEventListener?.('visibilitychange', vis);
    return () => { clearInterval(id); doc?.removeEventListener?.('visibilitychange', vis); };
  }, []);

  // Cuenta y sincronización: arranca cuando ya se han leído los datos del dispositivo.
  useEffect(() => {
    if (!ready) return;
    cloud.startCloud({
      getState: () => sRef.current,
      applyRemote: (st) => { fromCloud.current = true; sRef.current = st; setS(st); },
    });
  }, [ready]);

  const api = useMemo<Ctx>(() => {
    const set = (fn: (s: State) => State) => setS((prev) => fn(prev));
    return {
      s, ready, set,
      toggleMark: (habitId, date = today()) => {
        const exists = s.marks.some((m) => m.habitId === habitId && m.date === date);
        const key = `${habitId}|${date}`;
        set((p) => {
          const un = { ...(p.unmarked ?? {}) };
          if (exists) un[key] = new Date().toISOString(); else delete un[key];
          return {
            ...p,
            unmarked: un,
            marks: exists
              ? p.marks.filter((m) => !(m.habitId === habitId && m.date === date))
              : [...p.marks, { habitId, date, at: new Date().toISOString() }],
          };
        });
        return !exists;
      },
      saveMark: (habitId, date, value, note, unit, min) =>
        set((p) => ({
          ...p,
          marks: [
            ...p.marks.filter((m) => !(m.habitId === habitId && m.date === date)),
            { habitId, date, value, ...(unit ? { unit } : {}), ...(min ? { min: true } : {}), note, at: p.marks.find((m) => m.habitId === habitId && m.date === date)?.at ?? new Date().toISOString() },
          ],
        })),
      setPriority: (text) =>
        set((p) => ({
          ...p,
          priorities: [...p.priorities.filter((x) => x.date !== today()), ...(text.trim() ? [{ date: today(), text: text.trim(), done: false }] : [])],
        })),
      togglePriority: () =>
        set((p) => ({ ...p, priorities: p.priorities.map((x) => (x.date === today() ? { ...x, done: !x.done } : x)) })),
      addHabit: (h) => {
        const id = uid();
        set((p) => retone({ ...p, habits: [...p.habits, { ...h, id, createdAt: today() }] }));
        return id;
      },
      addMeta: (m, habitIds, fresh = []) => {
        const id = uid();
        set((p) => retone({
          ...p,
          metas: [...p.metas, { ...m, id, createdAt: today() }],
          habits: [
            ...p.habits.map((h) => (habitIds.includes(h.id) ? { ...h, metaId: id } : h)),
            ...fresh.map((h) => ({ ...h, color: m.color, metaId: id, id: uid(), createdAt: today() })),
          ],
        }));
        return id;
      },
      updateMeta: (id, patch) => set((p) => retone({ ...p, metas: p.metas.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
      linkHabit: (habitId, metaId) => set((p) => retone({ ...p, habits: p.habits.map((h) => (h.id === habitId ? { ...h, metaId: metaId ?? undefined } : h)) })),
      closeMeta: (id, how) => set((p) => ({ ...p, metas: p.metas.map((m) => (m.id === id ? { ...m, closed: { date: today(), how, habits: p.habits.filter((h) => h.metaId === id).map((h) => h.id) } } : m)) })),
      reopenMeta: (id) => set((p) => ({ ...p, metas: p.metas.map((m) => (m.id === id ? { ...m, closed: undefined, ojos: m.ojos?.uno ? { uno: m.ojos.uno } : undefined } : m)) })), // el segundo ojo se borra: aún no está conseguida
      updateHabit: (id, patch) => set((p) => ({ ...p, habits: p.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) })),
      remove: (kind, id) =>
        set((p) =>
          kind === 'meta'
            ? { ...p, metas: p.metas.filter((m) => m.id !== id), habits: p.habits.map((h) => (h.metaId === id ? { ...h, metaId: undefined } : h)), deleted: [...(p.deleted ?? []), id] }
            : kind === 'habit'
            ? { ...p, habits: p.habits.filter((h) => h.id !== id), marks: p.marks.filter((m) => m.habitId !== id), deleted: [...(p.deleted ?? []), id] }
            : { ...p, goals: p.goals.filter((g) => g.id !== id), entries: p.entries.filter((e) => e.goalId !== id), deleted: [...(p.deleted ?? []), id] },
        ),
      // Al borrar todo se recuerdan los ids para que otro dispositivo no los vuelva a traer.
      reset: (demo) => setS((p) => {
        const gone = [...(p.deleted ?? []), ...p.habits.map((h) => h.id), ...p.goals.map((g) => g.id), ...p.metas.map((m) => m.id)];
        return demo ? { ...makeDemo(), settings: p.settings, deleted: gone, seenVersion: p.seenVersion } : { ...emptyState(p.name), settings: p.settings, onboarded: true, deleted: gone, seenVersion: p.seenVersion };
      }),
      setSettings: (patch) => set((p) => ({ ...p, settings: { ...p.settings, ...patch } })),
      replaceAll: (st) => setS(st),
    };
  }, [s, ready, day]);

  return <StoreCtx.Provider value={api}>{children}</StoreCtx.Provider>;
}

export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('useStore fuera de StoreProvider');
  return c;
};
