// @ts-ignore
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.99.3';

export function getServiceClient(): SupabaseClient {
    const url = Deno.env.get('SUPABASE_URL');
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key) throw new Error('SUPABASE_URL/SERVICE_ROLE_KEY ausentes');
    return createClient(url, key, { auth: { persistSession: false } });
}

export async function getUserFromAuth(req: Request) {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) throw new Error('missing_authorization');

    const url = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const client = createClient(url, anonKey, {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) throw new Error('invalid_token');
    return data.user;
}
