import { Alert } from 'react-native';
import { supabase } from '@/lib/supabase';

export type RedeemResult =
    | 'success'
    | 'duplicate'
    | 'unauthenticated'
    | 'unavailable'
    | 'subscription_required'
    | 'error';

export interface RedeemOptions {
    onRequireLogin?: () => void;
    onRequireSubscription?: () => void;
    onSuccess?: () => void;
}

export async function redeemCoupon(couponId: string, options: RedeemOptions = {}): Promise<RedeemResult> {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
        Alert.alert('Acesso Restrito', 'Faça login para resgatar este cupom.', [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Fazer Login', onPress: options.onRequireLogin },
        ]);
        return 'unauthenticated';
    }

    const userId = session.user.id;

    const { data: existing } = await supabase
        .from('user_coupons')
        .select('id')
        .eq('id_usuario', userId)
        .eq('id_cupom', couponId)
        .limit(1);

    if (existing && existing.length > 0) {
        Alert.alert('Aviso', 'Você já possui este cupom! Acesse sua carteira para utilizá-lo.');
        return 'duplicate';
    }

    const { error } = await supabase
        .from('user_coupons')
        .insert([{ id_usuario: userId, id_cupom: couponId, status: 'disponivel' }]);

    if (error) {
        const msg = error.message || '';
        if (msg.includes('subscription_required')) {
            if (options.onRequireSubscription) {
                options.onRequireSubscription();
            } else {
                Alert.alert(
                    'Assinatura necessária',
                    'Para resgatar cupons você precisa ser assinante do JuaCupons. Assine agora para aproveitar todas as ofertas!',
                );
            }
            return 'subscription_required';
        }
        if (msg.includes('disponibilidade')) {
            Alert.alert('Esgotado', 'Este cupom não está mais disponível.');
            return 'unavailable';
        }
        Alert.alert('Aviso', 'Não foi possível resgatar. Tente novamente mais tarde.');
        return 'error';
    }

    Alert.alert('Cupom Resgatado! 🎉', 'Verifique sua Carteira (Meus Cupons).');
    options.onSuccess?.();
    return 'success';
}
