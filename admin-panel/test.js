const { supabase } = require('./src/lib/supabase');
(async () => {
    const { data, error } = await supabase.from('stores').select('*, profiles:id_lojista(nome)');
    console.log('DATA:', JSON.stringify(data, null, 2));
    console.log('ERROR:', JSON.stringify(error, null, 2));
})();
