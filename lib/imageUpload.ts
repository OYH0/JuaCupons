import * as FileSystem from 'expo-file-system/legacy';
import { decode } from 'base64-arraybuffer';
import { supabase } from './supabase';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'heic'] as const;

type Ext = (typeof ALLOWED_EXT)[number];

function extFromUri(uri: string): Ext {
    const raw = (uri.split('.').pop() || '').toLowerCase().split('?')[0];
    if ((ALLOWED_EXT as readonly string[]).includes(raw)) return raw as Ext;
    throw new Error(`Formato não suportado. Use: ${ALLOWED_EXT.join(', ')}.`);
}

function contentTypeFor(ext: Ext): string {
    return ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
}

export interface UploadImageParams {
    uri: string;
    bucket: string;
    path: string; // sem extensão — será concatenada
}

export async function uploadImage({ uri, bucket, path }: UploadImageParams): Promise<string> {
    const ext = extFromUri(uri);

    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) throw new Error('Arquivo não encontrado.');
    const size = (info as any).size;
    if (typeof size === 'number' && size > MAX_BYTES) {
        throw new Error(`Imagem muito grande (máximo ${MAX_BYTES / (1024 * 1024)}MB).`);
    }

    const base64 = await FileSystem.readAsStringAsync(uri, { encoding: 'base64' });
    const fullPath = `${path}.${ext}`;

    const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fullPath, decode(base64), { contentType: contentTypeFor(ext), upsert: false });

    if (error) throw error;

    const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
    return urlData.publicUrl;
}
