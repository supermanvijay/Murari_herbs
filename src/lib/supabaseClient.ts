import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CategoryId, Product } from '../data/catalog';
import {
  DEFAULT_STORE_SETTINGS,
  rowToProduct,
  type CampaignPost,
  type PromoCodeRule,
  type StoreSettings,
} from '../data/storeDefaults';

function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
const supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

let cachedClient: SupabaseClient | null = null;

export function isSupabasePublicConfigured(): boolean {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabasePublicConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

interface RawProductRow {
  id: string;
  sl_no: number;
  sku: string;
  slug: string;
  name: string;
  category_id: string;
  category_label: string;
  sub_category: string;
  offer: string;
  pack_size: string;
  price: number;
  bv: number;
  featured: boolean;
  in_stock: boolean;
  image: string;
  image_alt: string;
  short_description: string;
  details: string;
}

interface RawCampaignRow {
  id: string;
  ribbon: string;
  offer_tag: string;
  title: string;
  tagline: string;
  date: string;
  cta_label: string;
  image: string;
  image_alt: string;
  category: string;
  search_keyword: string | null;
  sort_order: number;
}

interface RawPublicSettingsRow {
  store_name: string;
  tagline: string;
  banner_title: string;
  address: string;
  phones: string;
  email: string;
  hours: string;
  official_portal: string;
  free_shipping_threshold: number;
  standard_shipping_fee: number;
  about_intro: string;
  shpl_story_1: string;
  shpl_story_2: string;
  shpl_founded: string;
  shpl_standards: string;
  promo_codes: Record<string, PromoCodeRule> | null;
}

export async function fetchPublicStorefrontFromSupabase(): Promise<{
  products: Product[];
  campaigns: CampaignPost[];
  settings: StoreSettings | null;
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const [productsRes, campaignsRes, settingsRes] = await Promise.all([
    client.from('products').select('*').order('sl_no', { ascending: true }),
    client.from('campaigns').select('*').order('sort_order', { ascending: true }),
    client.from('public_store_settings').select('*').limit(1),
  ]);

  if (productsRes.error && campaignsRes.error) {
    return null;
  }

  const products: Product[] = Array.isArray(productsRes.data)
    ? (productsRes.data as RawProductRow[]).map((row) =>
        rowToProduct({
          id: row.id,
          slNo: row.sl_no,
          sku: row.sku,
          slug: row.slug,
          name: row.name,
          categoryId: row.category_id,
          categoryLabel: row.category_label,
          subCategory: row.sub_category,
          offer: row.offer,
          packSize: row.pack_size,
          price: row.price,
          bv: row.bv,
          featured: row.featured,
          inStock: row.in_stock,
          image: row.image,
          imageAlt: row.image_alt,
          shortDescription: row.short_description,
          details: row.details,
        })
      )
    : [];

  const campaigns: CampaignPost[] = Array.isArray(campaignsRes.data)
    ? (campaignsRes.data as RawCampaignRow[]).map((row) => ({
        id: row.id,
        ribbon: row.ribbon,
        offerTag: row.offer_tag,
        title: row.title,
        tagline: row.tagline,
        date: row.date,
        ctaLabel: row.cta_label,
        image: row.image,
        imageAlt: row.image_alt,
        category: (row.category as CategoryId) || 'all',
        searchKeyword: row.search_keyword ?? '',
        sortOrder: row.sort_order,
      }))
    : [];

  let settings: StoreSettings | null = null;
  const sRow = (settingsRes.data as RawPublicSettingsRow[] | null)?.[0];
  if (sRow) {
    settings = {
      storeName: sRow.store_name,
      tagline: sRow.tagline,
      bannerTitle: sRow.banner_title,
      address: sRow.address,
      phones: sRow.phones,
      email: sRow.email,
      hours: sRow.hours,
      officialPortal: sRow.official_portal,
      freeShippingThreshold: sRow.free_shipping_threshold,
      standardShippingFee: sRow.standard_shipping_fee,
      aboutIntro: sRow.about_intro,
      shplStory1: sRow.shpl_story_1,
      shplStory2: sRow.shpl_story_2,
      shplFounded: sRow.shpl_founded,
      shplStandards: sRow.shpl_standards,
      adminEmails: [],
      promoCodes: sRow.promo_codes ?? DEFAULT_STORE_SETTINGS.promoCodes,
    };
  }

  return { products, campaigns, settings };
}

export function subscribeToStorefrontChanges(onUpdate: () => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const channel = client
    .channel('murari-storefront-live')
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'products' },
      () => onUpdate()
    )
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'campaigns' },
      () => onUpdate()
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
