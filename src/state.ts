// Estado de Tesela: valores por defecto, migración de versiones antiguas y fusión entre dispositivos.
import { GoalEntry, Settings, State } from './types';

export const DEFAULT_SETTINGS: Settings = { weekStart: 'lun', reduceMotion: false };

export const emptyState = (name = ''): State => ({
  v: 1, name, habits: [], marks: [], goals: [], entries: [], priorities: [], demo: false,
  settings: { ...DEFAULT_SETTINGS }, onboarded: false,
});

// Completa campos que no existían en versiones anteriores de los datos.
export const normalize = (raw: any): State => {
  const base = emptyState();
  const st: State = {
    ...base,
    ...raw,
    habits: Array.isArray(raw?.habits) ? raw.habits : [],
    marks: Array.isArray(raw?.marks) ? raw.marks : [],
    goals: Array.isArray(raw?.goals) ? raw.goals : [],
    entries: Array.isArray(raw?.entries) ? raw.entries : [],
    priorities: Array.isArray(raw?.priorities) ? raw.priorities : [],
    name: typeof raw?.name === 'string' ? raw.name : '',
    settings: { ...DEFAULT_SETTINGS, ...(raw?.settings ?? {}) },
  };
  st.entries = withEntryIds(st.entries);
  st.deleted = Array.isArray(raw?.deleted) ? raw.deleted : [];
  if (typeof raw?.onboarded !== 'boolean') st.onboarded = st.habits.length > 0 || st.goals.length > 0 || !!st.name;
  return st;
};


// Las aportaciones antiguas no tenían id: se le da uno estable (igual en todos los dispositivos).
const withEntryIds = (list: GoalEntry[]): GoalEntry[] => {
  const seen = new Map<string, number>();
  return list.map((e) => {
    if (e.id) return e;
    const k = `${e.goalId}|${e.date}|${e.amount}`;
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return { ...e, id: `${k}|${n}` };
  });
};

export const hasContent = (s: State) =>
  s.habits.length > 0 || s.goals.length > 0 || s.marks.length > 0 || s.priorities.length > 0;

// Junta dos versiones de los datos. Si algo está en las dos, gana `a` (la de este dispositivo).
export const mergeStates = (a: State, b: State): State => {
  const del = new Set([...(a.deleted ?? []), ...(b.deleted ?? [])]);
  const union = <T,>(x: T[], y: T[], key: (t: T) => string) => {
    const m = new Map<string, T>();
    y.forEach((i) => m.set(key(i), i));
    x.forEach((i) => m.set(key(i), i));
    return [...m.values()];
  };
  const habits = union(a.habits, b.habits, (h) => h.id).filter((h) => !del.has(h.id));
  const goals = union(a.goals, b.goals, (g) => g.id).filter((g) => !del.has(g.id));
  const hIds = new Set(habits.map((h) => h.id));
  const gIds = new Set(goals.map((g) => g.id));
  return {
    ...b,
    ...a,
    name: a.name || b.name,
    onboarded: a.onboarded || b.onboarded,
    gender: a.gender || b.gender,
    installedAt: a.installedAt || b.installedAt, // instalada en algún móvil: no se vuelve a pedir
    onboardedAt: [a.onboardedAt, b.onboardedAt].filter(Boolean).sort()[0],
    demo: false,
    habits,
    goals,
    marks: union(a.marks, b.marks, (m) => `${m.habitId}|${m.date}`).filter((m) => hIds.has(m.habitId)),
    entries: union(withEntryIds(a.entries), withEntryIds(b.entries), (e) => e.id!).filter((e) => gIds.has(e.goalId)),
    priorities: union(a.priorities, b.priorities, (p) => p.date),
    deleted: [...del],
  };
};

