// Sincronización con la cuenta (Supabase). La app funciona igual sin conexión:
// los datos viven en el dispositivo y se suben en cuanto hay red.
import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabase';
import { hasContent, mergeStates, normalize } from './state';
import { State } from './types';

type Meta = { userId: string | null; syncedAt: string | null; dirty: boolean };
export type SyncState = 'off' | 'syncing' | 'ok' | 'pending' | 'offline';
export type SyncStatus = { email: string | null; userId: string | null; state: SyncState; at: number | null };

const META_KEY = 'tesela:sync';
let meta: Meta = { userId: null, syncedAt: null, dirty: false };
let status: SyncStatus = { email: null, userId: null, state: 'off', at: null };
const listeners = new Set<() => void>();
const setStatus = (p: Partial<SyncStatus>) => { status = { ...status, ...p }; listeners.forEach((f) => f()); };
export const getStatus = () => status;
export const useSync = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, getStatus, getStatus);

type Ctx = { getState: () => State; applyRemote: (s: State) => void };
let ctx: Ctx | null = null;
let started = false;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let pushing: Promise<void> | null = null;
let pulling: Promise<void> | null = null;

const saveMeta = () => AsyncStorage.setItem(META_KEY, JSON.stringify(meta)).catch(() => {});
const device = () => { try { return String((globalThis as any).navigator?.userAgent ?? 'app').slice(0, 120); } catch { return 'app'; } };
const online = () => { try { return (globalThis as any).navigator?.onLine !== false; } catch { return true; } };
const idle = (): SyncState => (meta.dirty ? (online() ? 'pending' : 'offline') : 'ok');

export async function startCloud(c: Ctx) {
  ctx = c;
  if (started) return;
  started = true;
  try { const raw = await AsyncStorage.getItem(META_KEY); if (raw) meta = { ...meta, ...JSON.parse(raw) }; } catch { /* sin meta */ }

  supabase.auth.onAuthStateChange((event, session) => {
    const u = session?.user ?? null;
    setStatus({ email: u?.email ?? null, userId: u?.id ?? null });
    if (!u) { setStatus({ state: 'off' }); return; }
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') setTimeout(() => { pull(); }, 0);
  });

  const w: any = typeof window !== 'undefined' ? window : null;
  if (w?.addEventListener) {
    w.addEventListener('online', () => { if (meta.dirty) push(); else pull(); });
    w.addEventListener('offline', () => { if (status.userId) setStatus({ state: idle() }); });
    w.document?.addEventListener?.('visibilitychange', () => { if (w.document.visibilityState === 'visible') pull(); });
  }
  setInterval(() => { if (status.userId && meta.dirty) push(); }, 60000);
}

// La app avisa de cada cambio local.
export function markDirty() {
  if (!meta.dirty) { meta.dirty = true; saveMeta(); } // solo se escribe la primera vez
  if (!status.userId) return;
  if (status.state !== 'syncing' && status.state !== idle()) setStatus({ state: idle() });
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => { push(); }, 1200);
}

export function push(): Promise<void> {
  if (!ctx || !status.userId) return Promise.resolve();
  if (pushing) return pushing;
  pushing = (async () => {
    const uid = status.userId!;
    const snap = ctx!.getState();
    setStatus({ state: 'syncing' });
    const { data, error } = await supabase.from('user_state')
      .upsert({ user_id: uid, data: snap, device: device() })
      .select('updated_at').single();
    if (error || !data) { setStatus({ state: online() ? 'pending' : 'offline' }); return; }
    meta.userId = uid;
    meta.syncedAt = data.updated_at;
    meta.dirty = ctx!.getState() !== snap; // si cambió algo mientras subía, queda pendiente
    saveMeta();
    setStatus({ state: idle(), at: Date.now() });
    if (meta.dirty) markDirty();
  })().finally(() => { pushing = null; });
  return pushing;
}

export function pull(): Promise<void> {
  if (!ctx || !status.userId) return Promise.resolve();
  if (pulling) return pulling;
  pulling = (async () => {
    const uid = status.userId!;
    setStatus({ state: 'syncing' });
    const { data, error } = await supabase.from('user_state').select('data, updated_at').eq('user_id', uid).maybeSingle();
    if (error) { setStatus({ state: online() ? 'pending' : 'offline' }); return; }
    const local = ctx!.getState();

    if (!data) { // cuenta nueva: se sube lo que haya en el dispositivo
      meta.userId = uid; meta.dirty = true; saveMeta();
      await push();
      return;
    }
    const remote = normalize(data.data);

    if (meta.userId !== uid) { // primera vez de esta cuenta en este dispositivo
      const useMerge = hasContent(local) && !local.demo;
      const next = useMerge ? mergeStates(local, remote) : { ...remote, settings: local.settings, seenVersion: local.seenVersion ?? remote.seenVersion };
      meta = { userId: uid, syncedAt: data.updated_at, dirty: useMerge };
      saveMeta();
      ctx!.applyRemote(next);
      setStatus({ state: idle(), at: Date.now() });
      if (useMerge) await push();
      return;
    }
    if (data.updated_at === meta.syncedAt) { // nada nuevo en la nube
      if (meta.dirty) await push(); else setStatus({ state: 'ok', at: Date.now() });
      return;
    }
    // Hay cambios en la nube (desde otro dispositivo)
    if (!meta.dirty) {
      meta.syncedAt = data.updated_at; saveMeta();
      ctx!.applyRemote(remote);
      setStatus({ state: 'ok', at: Date.now() });
    } else {
      meta.syncedAt = data.updated_at; meta.dirty = true; saveMeta();
      ctx!.applyRemote(mergeStates(local, remote));
      await push();
    }
  })().finally(() => { pulling = null; });
  return pulling;
}

// ——— Cuenta ———
export async function sendCode(email: string) {
  const redirect = (() => { try { return (globalThis as any).location?.origin; } catch { return undefined; } })();
  const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: redirect } });
  return error ? error.message : null;
}

export async function verifyCode(email: string, code: string) {
  let { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) {
    const r = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
    if (!r.error) error = null;
  }
  if (error) return error.message;
  const { data } = await supabase.auth.getUser();
  if (data.user) setStatus({ email: data.user.email ?? null, userId: data.user.id });
  await pull();
  return null;
}

// Cierra sesión. Antes sube lo pendiente; si no puede, no cierra para no perder nada.
export async function signOut(): Promise<string | null> {
  if (meta.dirty && status.userId) {
    await push();
    if (meta.dirty) return 'Hay cambios sin subir y no hay conexión. Prueba cuando tengas red.';
  }
  await supabase.auth.signOut().catch(() => {});
  meta = { userId: null, syncedAt: null, dirty: false };
  saveMeta();
  setStatus({ email: null, userId: null, state: 'off', at: null });
  return null;
}

// Borra los datos de la nube de esta cuenta (cuando la persona lo pide desde Ajustes).
export async function deleteCloudData(): Promise<string | null> {
  if (!status.userId) return null;
  const { error } = await supabase.from('user_state').delete().eq('user_id', status.userId);
  return error ? error.message : null;
}
