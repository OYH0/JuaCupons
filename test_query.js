import { createClient } from '@supabase/supabase-js';

// We need the local supabase URL and anon key.
// Looking at lib/supabase.ts to get the values might be better, but they are likely env variables.
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';
dotenv.config({ path: '/home/ohayo/Documentos/Projetos/Cupons/JuaCupons/.env' });

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testFetch() {
    const { data, error } = await supabase
        .from('coupons')
        .select(`
      id, titulo, data_validade,
      stores (nome, logo_url)
    `)
        .eq('is_premium', false);

    if (error) {
        console.log("ERROR RECEIVED:", JSON.stringify(error, null, 2));
    } else {
        console.log("SUCCESS. Data sample:", data.slice(0, 1));
    }
}

testFetch();
