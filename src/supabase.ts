import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// Proyecto «tesela» en Supabase (París). La clave publicable está pensada para ir en la app:
// la seguridad la ponen las reglas de la base de datos (cada persona solo ve lo suyo).
export const SUPABASE_URL = 'https://fpspujyyqmocuvfkzeai.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_WV25lNuJqjDsQMtTi9dpkA_R8HqUrAN';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});
