import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

const supabaseUrl = normalizeSupabaseUrl(
  process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
);
const supabaseSecretKey = (process.env.SUPABASE_SECRET_KEY || '').trim();

let cachedAdminClient: SupabaseClient | null = null;
let bucketReadyPromise: Promise<void> | null = null;

export const STORE_IMAGES_BUCKET = 'product-images';

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseSecretKey);
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseUrl || !supabaseSecretKey) {
    throw new Error(
      'Supabase server credentials (SUPABASE_URL, SUPABASE_SECRET_KEY) are not configured.'
    );
  }
  if (!cachedAdminClient) {
    cachedAdminClient = createClient(supabaseUrl, supabaseSecretKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedAdminClient;
}

async function ensureStoreImagesBucket(supabase: SupabaseClient): Promise<void> {
  if (bucketReadyPromise) return bucketReadyPromise;

  bucketReadyPromise = (async () => {
    try {
      const { data: buckets, error: listErr } =
        await supabase.storage.listBuckets();
      if (listErr) throw listErr;
      const exists = buckets?.some((b) => b.name === STORE_IMAGES_BUCKET);
      if (!exists) {
        const { error: createErr } = await supabase.storage.createBucket(
          STORE_IMAGES_BUCKET,
          {
            public: true,
            fileSizeLimit: 4 * 1024 * 1024,
            allowedMimeTypes: [
              'image/jpeg',
              'image/png',
              'image/webp',
              'image/gif',
            ],
          }
        );
        if (
          createErr &&
          !String(createErr.message || '').toLowerCase().includes('already exists')
        ) {
          throw createErr;
        }
      }
    } catch (error) {
      bucketReadyPromise = null;
      throw error;
    }
  })();

  return bucketReadyPromise;
}

export async function uploadStoreImage(
  buffer: Buffer,
  contentType: string,
  ext: string,
  folder: 'products' | 'campaigns'
): Promise<string> {
  const supabase = getSupabaseAdmin();
  await ensureStoreImagesBucket(supabase);

  const safeFolder = folder === 'campaigns' ? 'campaigns' : 'products';
  const filePath = `${safeFolder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;

  const { error: uploadErr } = await supabase.storage
    .from(STORE_IMAGES_BUCKET)
    .upload(filePath, buffer, {
      contentType,
      upsert: false,
      cacheControl: '31536000',
    });

  if (uploadErr) {
    console.error('Supabase Storage upload failed:', uploadErr);
    throw new Error('Failed to upload image to storage.', { cause: uploadErr });
  }

  const { data } = supabase.storage
    .from(STORE_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  if (!data?.publicUrl) {
    throw new Error('Could not generate public image URL.');
  }
  return data.publicUrl;
}
