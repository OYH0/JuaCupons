const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
dotenv.config();

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = createClient(url, key);

(async () => {
    const { data, error } = await supabase
        .from('coupons')
        .select('id, titulo, data_validade, stores(nome, logo_url)')
        .eq('is_premium', false);

    if (error) {
        console.log('API ERROR:', JSON.stringify(error, null, 2));
    } else {
        console.log('SUCCESS:', data?.length);
    }
})();
