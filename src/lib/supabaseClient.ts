import {
  createClient,
  type RealtimeChannel,
  type RealtimePostgresChangesPayload,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type { CategoryId, Product } from '../data/catalog';
import {
  DEFAULT_STORE_SETTINGS,
  rowToProduct,
  type CampaignPost,
  type PromoCodeRule,
  type StoreSettings,
} from '../data/storeDefaults';
import {
  sortProductsNewestFirst,
  type RealtimeEventType,
} from '../utils/realtimeSync';

function normalizeSupabaseUrl(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/\/rest\/v1\/?$/i, '').replace(/\/+$/, '');
}

let supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL);
let supabasePublishableKey = (
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();
if (supabasePublishableKey.startsWith('sb_secret_')) {
  supabasePublishableKey = '';
}

let cachedClient: SupabaseClient | null = null;
let runtimeConfigPromise: Promise<boolean> | null = null;
const SYNC_CHANNEL_NAME = 'murari_essentials_live_sync';

export type RealtimeTable =
  | 'products'
  | 'categories'
  | 'banners'
  | 'site_settings'
  | 'campaigns';

export type RealtimeConnectionState = 'connecting' | 'connected' | 'reconnecting';

export interface RealtimeTablePayload<TRow = Record<string, unknown>> {
  table: RealtimeTable;
  eventType: RealtimeEventType;
  new: TRow | null;
  old: TRow | null;
}

type TableListener = (payload: RealtimeTablePayload<Record<string, unknown>>) => void;
type StatusListener = (state: RealtimeConnectionState) => void;

interface ManagedChannel {
  channel: RealtimeChannel;
  listeners: Set<TableListener>;
  status: string;
  intentionalClose: boolean;
  retryCount: number;
  reconnectTimer: number | null;
}

const managedChannels = new Map<RealtimeTable, ManagedChannel>();
const statusListeners = new Set<StatusListener>();
let lastBroadcastState: RealtimeConnectionState = 'connecting';

function computeConnectionState(): RealtimeConnectionState {
  if (!isSupabasePublicConfigured()) return 'connected';
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return 'reconnecting';
  }
  const entries = Array.from(managedChannels.values());
  if (entries.length === 0) return 'connecting';
  if (entries.some((e) => e.status === 'CHANNEL_ERROR' || e.status === 'TIMED_OUT' || e.status === 'CLOSED')) {
    return 'reconnecting';
  }
  if (entries.every((e) => e.status === 'SUBSCRIBED')) {
    return 'connected';
  }
  return lastBroadcastState === 'reconnecting' ? 'reconnecting' : 'connecting';
}

function emitConnectionState(): void {
  const next = computeConnectionState();
  lastBroadcastState = next;
  for (const listener of statusListeners) {
    listener(next);
  }
}

export function subscribeToRealtimeStatus(listener: StatusListener): () => void {
  statusListeners.add(listener);
  listener(computeConnectionState());
  return () => {
    statusListeners.delete(listener);
  };
}

export function isSupabasePublicConfigured(): boolean {
  return Boolean(supabaseUrl && supabasePublishableKey);
}

export async function loadRuntimeSupabaseConfig(): Promise<boolean> {
  if (isSupabasePublicConfigured()) return true;
  if (typeof window === 'undefined') return false;
  if (runtimeConfigPromise) return runtimeConfigPromise;

  runtimeConfigPromise = (async () => {
    try {
      const res = await fetch('/api/public-config', { cache: 'no-store' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        return false;
      }
      const data = await res.json();
      const nextUrl = normalizeSupabaseUrl(data?.supabaseUrl);
      const nextKey = String(data?.supabasePublishableKey ?? '').trim();
      if (nextUrl && nextKey && !nextKey.startsWith('sb_secret_')) {
        supabaseUrl = nextUrl;
        supabasePublishableKey = nextKey;
        cachedClient = null;
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      if (!isSupabasePublicConfigured()) {
        runtimeConfigPromise = null;
      }
    }
  })();

  return runtimeConfigPromise;
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabasePublicConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
      },
    });
  }
  return cachedClient;
}

export async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  const ready = await loadRuntimeSupabaseConfig();
  return ready ? getSupabaseClient() : null;
}

export function broadcastStorefrontUpdate(): void {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({ type: 'storefront_updated', at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted browsers
  }
}

export function subscribeToLocalSync(onUpdate: () => void): () => void {
  try {
    if (typeof BroadcastChannel === 'undefined') return () => {};
    const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
    ch.onmessage = (event) => {
      if (event.data?.type === 'storefront_updated') {
        onUpdate();
      }
    };
    return () => ch.close();
  } catch {
    return () => {};
  }
}

export interface RawProductRow {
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
  discount_price?: number | null;
  stock_quantity?: number | null;
  images?: string[] | null;
  is_active?: boolean | null;
  is_featured?: boolean | null;
  created_at?: string | null;
  bv: number;
  featured: boolean;
  in_stock: boolean;
  image: string;
  image_alt: string;
  short_description: string;
  details: string;
  description?: string | null;
}

export function mapRawProductRow(row: RawProductRow): Product {
  const gallery = Array.isArray(row.images) ? row.images.filter(Boolean) : [];
  return rowToProduct({
    id: row.id,
    slNo: Number(row.sl_no ?? 0),
    sku: row.sku ?? '',
    slug: row.slug ?? row.id,
    name: row.name ?? '',
    categoryId: row.category_id ?? 'wellness',
    categoryLabel: row.category_label ?? 'Health & Wellness',
    subCategory: row.sub_category ?? 'General',
    offer: row.offer ?? 'Single',
    packSize: row.pack_size ?? '1pc',
    price: Number.isFinite(Number(row.price)) ? Number(row.price) : 0,
    discountPrice: (() => {
      const regular = Number(row.price);
      const disc =
        row.discount_price === null || row.discount_price === undefined
          ? NaN
          : Number(row.discount_price);
      return Number.isFinite(disc) && disc > 0 && disc < regular
        ? disc
        : undefined;
    })(),
    stockQuantity:
      row.stock_quantity === null || row.stock_quantity === undefined
        ? undefined
        : Number(row.stock_quantity),
    images: gallery.length > 0 ? gallery : undefined,
    isActive: row.is_active ?? true,
    createdAt: row.created_at ?? undefined,
    bv: Number(row.bv ?? 0),
    featured: Boolean(row.is_featured ?? row.featured),
    inStock:
      Boolean(row.in_stock ?? true) &&
      (row.stock_quantity === null ||
        row.stock_quantity === undefined ||
        Number(row.stock_quantity) > 0),
    image: gallery[0] || row.image || '',
    imageAlt: row.image_alt || row.name || '',
    shortDescription: row.short_description || row.name || '',
    details: row.description || row.details || row.short_description || '',
  });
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

  if (productsRes.error) {
    console.error('Supabase public products query failed:', productsRes.error);
    return null;
  }
  if (campaignsRes.error) {
    console.error('Supabase public campaigns query failed:', campaignsRes.error);
  }
  if (settingsRes.error) {
    console.error('Supabase public settings query failed:', settingsRes.error);
  }

  const products: Product[] = Array.isArray(productsRes.data)
    ? sortProductsNewestFirst(
        (productsRes.data as RawProductRow[])
          .filter((row) => row.is_active !== false)
          .map(mapRawProductRow)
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

function clearReconnectTimer(entry: ManagedChannel): void {
  if (entry.reconnectTimer !== null) {
    window.clearTimeout(entry.reconnectTimer);
    entry.reconnectTimer = null;
  }
}

function scheduleReconnect(table: RealtimeTable, entry: ManagedChannel): void {
  if (entry.intentionalClose || entry.listeners.size === 0) return;
  if (entry.reconnectTimer !== null) return;
  const delay = Math.min(15000, 1000 * 2 ** Math.min(entry.retryCount, 4));
  entry.retryCount += 1;
  entry.reconnectTimer = window.setTimeout(() => {
    entry.reconnectTimer = null;
    if (entry.intentionalClose || entry.listeners.size === 0) return;
    recreateTableChannel(table, entry);
  }, delay);
}

function attachTableChannel(table: RealtimeTable, entry: ManagedChannel): void {
  const client = getSupabaseClient();
  if (!client) return;

  const channel = client
    .channel(`public:${table}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
        const eventType = payload.eventType as RealtimeEventType;
        const normalized: RealtimeTablePayload<Record<string, unknown>> = {
          table,
          eventType,
          new:
            payload.new && Object.keys(payload.new).length > 0
              ? payload.new
              : null,
          old:
            payload.old && Object.keys(payload.old).length > 0
              ? payload.old
              : null,
        };
        for (const listener of entry.listeners) {
          listener(normalized);
        }
      }
    )
    .subscribe((status) => {
      if (entry.intentionalClose) return;
      entry.status = status;
      if (status === 'SUBSCRIBED') {
        entry.retryCount = 0;
        clearReconnectTimer(entry);
      } else if (
        status === 'CHANNEL_ERROR' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED'
      ) {
        scheduleReconnect(table, entry);
      }
      emitConnectionState();
    });

  entry.channel = channel;
}

function recreateTableChannel(table: RealtimeTable, entry: ManagedChannel): void {
  const client = getSupabaseClient();
  if (!client || entry.intentionalClose || entry.listeners.size === 0) return;
  clearReconnectTimer(entry);
  const oldChannel = entry.channel;
  entry.status = 'CONNECTING';
  // Remove previous channel instance first so channel names stay 1-per-table
  void client.removeChannel(oldChannel).finally(() => {
    if (entry.intentionalClose || entry.listeners.size === 0) return;
    attachTableChannel(table, entry);
    emitConnectionState();
  });
}

export function subscribeToRealtimeTable(
  table: RealtimeTable,
  listener: TableListener
): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  let entry = managedChannels.get(table);
  if (!entry) {
    entry = {
      channel: null as unknown as RealtimeChannel,
      listeners: new Set([listener]),
      status: 'CONNECTING',
      intentionalClose: false,
      retryCount: 0,
      reconnectTimer: null,
    };
    managedChannels.set(table, entry);
    attachTableChannel(table, entry);
    emitConnectionState();
  } else {
    entry.listeners.add(listener);
  }

  return () => {
    const current = managedChannels.get(table);
    if (!current) return;
    current.listeners.delete(listener);
    if (current.listeners.size === 0) {
      current.intentionalClose = true;
      clearReconnectTimer(current);
      managedChannels.delete(table);
      void client.removeChannel(current.channel);
      emitConnectionState();
    }
  };
}

export function forceReconnectRealtime(): void {
  if (!isSupabasePublicConfigured()) return;
  for (const [table, entry] of managedChannels.entries()) {
    if (entry.intentionalClose || entry.listeners.size === 0) continue;
    if (entry.status !== 'SUBSCRIBED') {
      entry.retryCount = 0;
      recreateTableChannel(table, entry);
    }
  }
  emitConnectionState();
}

export const ACTIVE_REALTIME_TABLES: RealtimeTable[] = [
  'products',
  'campaigns',
];

export function subscribeToStorefrontChanges(onUpdate: () => void): () => void {
  const unsubLocal = subscribeToLocalSync(onUpdate);
  const unsubs = ACTIVE_REALTIME_TABLES.map((table) =>
    subscribeToRealtimeTable(table, () => onUpdate())
  );

  return () => {
    unsubLocal();
    for (const unsub of unsubs) {
      unsub();
    }
  };
}
