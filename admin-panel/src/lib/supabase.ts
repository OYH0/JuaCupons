import { createClient } from '@supabase/supabase-js';

// No admin panel (que roda localmente no browser do PC do desenvolvedor)
// usamos 127.0.0.1 em vez do IP para o emulador.
const supabaseUrl = 'http://127.0.0.1:54321';
const supabaseAnonKey = 'sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
