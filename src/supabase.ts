import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoTrueClient } from '@supabase/auth-js';
import { PostgrestClient } from '@supabase/postgrest-js';

// Proyecto «tesela» en Supabase (París). La clave publicable está pensada para ir en la app:
// la seguridad la ponen las reglas de la base de datos (cada persona solo ve lo suyo).
export const SUPABASE_URL = 'https://fpspujyyqmocuvfkzeai.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_WV25lNuJqjDsQMtTi9dpkA_R8HqUrAN';

// Cliente ligero: solo las dos piezas que usa Tesela (cuenta por código y la tabla user_state).
// supabase-js completo traía también tiempo real, archivos y más: ~115 KB que no usamos.
// Se configura igual que supabase-js para que las sesiones ya iniciadas sigan valiendo.
const auth = new GoTrueClient({
  url: `${SUPABASE_URL}/auth/v1`,
  headers: { Authorization: `Bearer ${SUPABASE_KEY}`, apikey: SUPABASE_KEY },
  storageKey: 'sb-fpspujyyqmocuvfkzeai-auth-token', // la misma clave que usaba supabase-js
  storage: AsyncStorage,
  persistSession: true,
  autoRefreshToken: true,
  detectSessionInUrl: true,
  flowType: 'implicit',
});

// Cada consulta lleva la clave y, si hay sesión, el token del usuario (para las reglas de la tabla).
const fetchWithAuth: typeof fetch = async (input, init) => {
  const { data } = await auth.getSession();
  const headers = new Headers(init?.headers);
  if (!headers.has('apikey')) headers.set('apikey', SUPABASE_KEY);
  if (!headers.has('Authorization')) headers.set('Authorization', `Bearer ${data.session?.access_token ?? SUPABASE_KEY}`);
  return fetch(input, { ...init, headers });
};
const rest = new PostgrestClient(`${SUPABASE_URL}/rest/v1`, { fetch: fetchWithAuth });

export const supabase = { auth, from: (table: string) => rest.from(table) };
