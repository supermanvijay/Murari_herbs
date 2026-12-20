import { PRODUCTS, type CategoryId, type OfferType, type Product } from '../data/catalog.ts';
import {
  buildProductSlug,
  CATEGORY_LABELS_MAP,
  DEFAULT_ADMIN_EMAILS,
  DEFAULT_CAMPAIGNS,
  DEFAULT_STORE_SETTINGS,
  isSafeMediaUrl,
  isValidEmail,
  normalizeEmail,
  ORDER_STATUS_OPTIONS,
  PRIMARY_OWNER_EMAIL,
  rowToProduct,
  type CampaignPost,
  type OrderStatus,
  type PromoCodeRule,
  type StoreSettings,
} from '../data/storeDefaults.ts';
import { getSupabaseAdmin } from '../lib/supabaseAdmin.ts';
import {
  calculateOrderTotals,
  validateShippingAddress,
  type CartItem,
  type OrderRecord,
  type PaymentMethod,
  type ShippingAddress,
} from '../utils/storeLogic.ts';
import type { CreateOrderPayload, ProductUpsertInput } from './storeRepo.ts';

let seedPromise: Promise<void> | null = null;

interface DbProductRow {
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

interface DbSettingsRow {
  id: string;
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
  admin_emails: string[] | null;
  promo_codes: Record<string, PromoCodeRule> | null;
}

interface DbCampaignRow {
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

interface DbOrderRow {
  order_id: string;
  created_at: string;
  status: string;
  payment_method: string;
  promo_code: string | null;
  full_name: string;
  phone: string;
  email: string | null;
  address_line: string;
  city: string;
  state: string;
  postal_code: string;
  notes: string | null;
  items: OrderRecord['items'];
  totals: Omit<OrderRecord['totals'], 'appliedPromoCode'>;
}

function isMissingColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === 'PGRST204' ||
    error.code === '42703' ||
    /column .* does not exist/i.test(error.message ?? '') ||
    /could not find the .* column/i.test(error.message ?? '')
  );
}

function sortProductsForStorefront(products: Product[]): Product[] {
  const SEEDED_SL_MAX = 324;
  return [...products].sort((a, b) => {
    const aIsNew = a.slNo > SEEDED_SL_MAX;
    const bIsNew = b.slNo > SEEDED_SL_MAX;
    if (aIsNew && !bIsNew) return -1;
    if (!aIsNew && bIsNew) return 1;
    if (aIsNew && bIsNew) {
      if (a.createdAt && b.createdAt && a.createdAt !== b.createdAt) {
        return b.createdAt.localeCompare(a.createdAt);
      }
      return b.slNo - a.slNo;
    }
    return a.slNo - b.slNo;
  });
}

function mapProductRow(row: DbProductRow): Product {
  const images =
    Array.isArray(row.images) && row.images.filter(Boolean).length > 0
      ? row.images.filter(Boolean)
      : row.image
      ? [row.image]
      : [];
  const stockQty =
    typeof row.stock_quantity === 'number' && Number.isFinite(row.stock_quantity)
      ? row.stock_quantity
      : undefined;
  const effectiveInStock =
    row.in_stock && (stockQty === undefined || stockQty > 0);
  const discountPrice =
    typeof row.discount_price === 'number' &&
    row.discount_price > 0 &&
    row.discount_price < row.price
      ? row.discount_price
      : undefined;

  return rowToProduct({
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
    discountPrice,
    stockQuantity: stockQty,
    images,
    isActive: row.is_active !== false,
    createdAt: row.created_at ?? undefined,
    bv: row.bv,
    featured: Boolean(row.is_featured ?? row.featured),
    inStock: effectiveInStock,
    image: images[0] || row.image,
    imageAlt: row.image_alt,
    shortDescription: row.short_description,
    details: row.description || row.details,
  });
}

function mapSettingsRow(row: DbSettingsRow): StoreSettings {
  return {
    storeName: row.store_name,
    tagline: row.tagline,
    bannerTitle: row.banner_title,
    address: row.address,
    phones: row.phones,
    email: row.email,
    hours: row.hours,
    officialPortal: row.official_portal,
    freeShippingThreshold: row.free_shipping_threshold,
    standardShippingFee: row.standard_shipping_fee,
    aboutIntro: row.about_intro,
    shplStory1: row.shpl_story_1,
    shplStory2: row.shpl_story_2,
    shplFounded: row.shpl_founded,
    shplStandards: row.shpl_standards,
    adminEmails: Array.isArray(row.admin_emails)
      ? row.admin_emails
      : DEFAULT_ADMIN_EMAILS,
    promoCodes: row.promo_codes ?? DEFAULT_STORE_SETTINGS.promoCodes,
  };
}

function mapCampaignRow(row: DbCampaignRow): CampaignPost {
  return {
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
  };
}

function mapOrderRow(row: DbOrderRow): OrderRecord {
  return {
    orderId: row.order_id,
    createdAt: row.created_at,
    status: row.status as OrderRecord['status'],
    paymentMethod: row.payment_method as PaymentMethod,
    address: {
      fullName: row.full_name,
      phone: row.phone,
      email: row.email ?? '',
      addressLine: row.address_line,
      city: row.city,
      state: row.state,
      postalCode: row.postal_code,
      notes: row.notes ?? '',
    },
    items: Array.isArray(row.items) ? row.items : [],
    totals: {
      ...row.totals,
      appliedPromoCode: row.promo_code || null,
    },
  };
}

export async function sbEnsureSeededStorefront(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const supabase = getSupabaseAdmin();
    try {
      const { data: existingSettings, error: settingsErr } = await supabase
        .from('store_settings')
        .select('id')
        .eq('id', 'default')
        .limit(1);

      if (settingsErr) throw settingsErr;

      if (!existingSettings || existingSettings.length === 0) {
        const { error: insertErr } = await supabase.from('store_settings').upsert(
          {
            id: 'default',
            store_name: DEFAULT_STORE_SETTINGS.storeName,
            tagline: DEFAULT_STORE_SETTINGS.tagline,
            banner_title: DEFAULT_STORE_SETTINGS.bannerTitle,
            address: DEFAULT_STORE_SETTINGS.address,
            phones: DEFAULT_STORE_SETTINGS.phones,
            email: DEFAULT_STORE_SETTINGS.email,
            hours: DEFAULT_STORE_SETTINGS.hours,
            official_portal: DEFAULT_STORE_SETTINGS.officialPortal,
            free_shipping_threshold: DEFAULT_STORE_SETTINGS.freeShippingThreshold,
            standard_shipping_fee: DEFAULT_STORE_SETTINGS.standardShippingFee,
            about_intro: DEFAULT_STORE_SETTINGS.aboutIntro,
            shpl_story_1: DEFAULT_STORE_SETTINGS.shplStory1,
            shpl_story_2: DEFAULT_STORE_SETTINGS.shplStory2,
            shpl_founded: DEFAULT_STORE_SETTINGS.shplFounded,
            shpl_standards: DEFAULT_STORE_SETTINGS.shplStandards,
            admin_emails: DEFAULT_STORE_SETTINGS.adminEmails,
            promo_codes: DEFAULT_STORE_SETTINGS.promoCodes,
          },
          { onConflict: 'id', ignoreDuplicates: true }
        );
        if (insertErr) throw insertErr;

        await sbRestoreDefaultCatalogProducts();
      }

      const { data: existingCampaigns, error: campErr } = await supabase
        .from('campaigns')
        .select('id')
        .limit(1);

      if (campErr) throw campErr;

      if (!existingCampaigns || existingCampaigns.length === 0) {
        const { error: insertCampErr } = await supabase.from('campaigns').upsert(
          DEFAULT_CAMPAIGNS.map((c) => ({
            id: c.id,
            ribbon: c.ribbon,
            offer_tag: c.offerTag,
            title: c.title,
            tagline: c.tagline,
            date: c.date,
            cta_label: c.ctaLabel,
            image: c.image,
            image_alt: c.imageAlt,
            category: c.category,
            search_keyword: c.searchKeyword ?? '',
            sort_order: c.sortOrder,
          })),
          { onConflict: 'id', ignoreDuplicates: true }
        );
        if (insertCampErr) throw insertCampErr;
      }
    } catch (error) {
      seedPromise = null;
      throw error;
    }
  })();

  return seedPromise;
}

export async function sbGetOrCreateUser(uid: string, email: string) {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const normalized = normalizeEmail(email);

  const [{ data: settingsRow }, { data: adminUserRow }] = await Promise.all([
    supabase
      .from('store_settings')
      .select('admin_emails')
      .eq('id', 'default')
      .maybeSingle(),
    supabase
      .from('admin_users')
      .select('id, user_id, email, role')
      .ilike('email', normalized)
      .maybeSingle(),
  ]);

  const configuredAdmins = Array.isArray(settingsRow?.admin_emails)
    ? (settingsRow.admin_emails as string[]).map(normalizeEmail)
    : DEFAULT_ADMIN_EMAILS;

  const isInAdminUsersTable =
    Boolean(adminUserRow) &&
    String(adminUserRow?.role || '').toLowerCase() === 'admin';

  const isAdmin =
    isInAdminUsersTable ||
    normalized === normalizeEmail(PRIMARY_OWNER_EMAIL) ||
    configuredAdmins.includes(normalized);
  const role = isAdmin ? 'admin' : 'customer';

  // Link Supabase Auth user_id onto admin_users record for RLS auth.uid() checks
  if (isInAdminUsersTable && adminUserRow?.id && !adminUserRow.user_id) {
    await supabase
      .from('admin_users')
      .update({ user_id: uid })
      .eq('id', adminUserRow.id);
  }

  const { data: upserted, error } = await supabase
    .from('users')
    .upsert({ uid, email: normalized, role }, { onConflict: 'uid' })
    .select('*')
    .single();

  if (error) {
    console.error('Supabase error in sbGetOrCreateUser:', error);
    // Still honor verified admin_users / allowlist if legacy users table is absent
    return { uid, email: normalized, role };
  }
  return upserted;
}

export async function sbGetStorefrontData(options?: {
  includeHidden?: boolean;
}): Promise<{
  settings: StoreSettings;
  products: Product[];
  campaigns: CampaignPost[];
}> {
  try {
    await sbEnsureSeededStorefront();
    const supabase = getSupabaseAdmin();

    const [settingsRes, productsRes, campaignsRes] = await Promise.all([
      supabase.from('store_settings').select('*').eq('id', 'default').limit(1),
      supabase.from('products').select('*').order('sl_no', { ascending: true }),
      supabase.from('campaigns').select('*').order('sort_order', { ascending: true }),
    ]);

    if (settingsRes.error) throw settingsRes.error;
    if (productsRes.error) throw productsRes.error;
    if (campaignsRes.error) throw campaignsRes.error;

    const settingsRow = (settingsRes.data as DbSettingsRow[])?.[0];
    const settings = settingsRow
      ? mapSettingsRow(settingsRow)
      : DEFAULT_STORE_SETTINGS;

    const mappedProducts = ((productsRes.data as DbProductRow[]) ?? [])
      .filter((row) => options?.includeHidden || row.is_active !== false)
      .map(mapProductRow);

    return {
      settings: { ...settings, adminEmails: [] },
      products: sortProductsForStorefront(mappedProducts),
      campaigns: ((campaignsRes.data as DbCampaignRow[]) ?? []).map(mapCampaignRow),
    };
  } catch (error) {
    console.error('Supabase error in sbGetStorefrontData:', error);
    throw new Error('Database query failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function sbGetAdminSettings(): Promise<StoreSettings> {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .select('*')
    .eq('id', 'default')
    .limit(1);
  if (error) {
    console.error('Supabase error in sbGetAdminSettings:', error);
    throw new Error('Failed to load store settings.', { cause: error });
  }
  const row = (data as DbSettingsRow[])?.[0];
  return row ? mapSettingsRow(row) : DEFAULT_STORE_SETTINGS;
}

export async function sbUpdateAdminSettings(
  input: Partial<StoreSettings>
): Promise<StoreSettings> {
  await sbEnsureSeededStorefront();
  const current = await sbGetAdminSettings();

  const storeName = String(input.storeName ?? current.storeName).trim();
  const tagline = String(input.tagline ?? current.tagline).trim();
  const bannerTitle = String(input.bannerTitle ?? current.bannerTitle).trim();
  const address = String(input.address ?? current.address).trim();
  const phones = String(input.phones ?? current.phones).trim();
  const email = String(input.email ?? current.email).trim();
  const hours = String(input.hours ?? current.hours).trim();
  const officialPortal = String(
    input.officialPortal ?? current.officialPortal
  ).trim();

  if (!storeName || !address || !phones || !isValidEmail(email)) {
    throw new Error('Please fill valid store name, address, phones, and email.');
  }
  if (/^javascript:/i.test(officialPortal)) {
    throw new Error('Invalid official portal value.');
  }

  const freeShippingThreshold = Math.max(
    0,
    Math.round(Number(input.freeShippingThreshold ?? current.freeShippingThreshold))
  );
  const standardShippingFee = Math.max(
    0,
    Math.round(Number(input.standardShippingFee ?? current.standardShippingFee))
  );

  const rawAdminEmails = Array.isArray(input.adminEmails)
    ? input.adminEmails
    : current.adminEmails;
  const cleanedAdmins = Array.from(
    new Set([
      normalizeEmail(PRIMARY_OWNER_EMAIL),
      ...rawAdminEmails.map(normalizeEmail).filter(isValidEmail),
    ])
  );

  const nextPromoCodes: Record<string, PromoCodeRule> = {};
  const sourcePromos = input.promoCodes ?? current.promoCodes;
  for (const [rawKey, rule] of Object.entries(sourcePromos)) {
    const code = String(rule?.code || rawKey)
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (!code || code.length < 2) continue;
    const percent = Math.min(90, Math.max(1, Math.round(Number(rule.percent) || 5)));
    const maxDiscount = Math.max(0, Math.round(Number(rule.maxDiscount) || 0));
    const label = String(
      rule.label || `${percent}% off (up to ₹${maxDiscount})`
    ).trim();
    nextPromoCodes[code] = { code, percent, maxDiscount, label };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('store_settings')
    .update({
      store_name: storeName,
      tagline,
      banner_title: bannerTitle,
      address,
      phones,
      email,
      hours,
      official_portal: officialPortal,
      free_shipping_threshold: freeShippingThreshold,
      standard_shipping_fee: standardShippingFee,
      about_intro: String(input.aboutIntro ?? current.aboutIntro).trim(),
      shpl_story_1: String(input.shplStory1 ?? current.shplStory1).trim(),
      shpl_story_2: String(input.shplStory2 ?? current.shplStory2).trim(),
      shpl_founded: String(input.shplFounded ?? current.shplFounded).trim(),
      shpl_standards: String(input.shplStandards ?? current.shplStandards).trim(),
      admin_emails: cleanedAdmins,
      promo_codes: nextPromoCodes,
      updated_at: new Date().toISOString(),
    })
    .eq('id', 'default')
    .select('*')
    .single();

  if (error) {
    console.error('Supabase error in sbUpdateAdminSettings:', error);
    throw new Error('Failed to save store settings.', { cause: error });
  }
  return mapSettingsRow(data as DbSettingsRow);
}

export async function sbUpsertAdminProduct(
  input: ProductUpsertInput,
  existingId?: string
): Promise<Product> {
  const name = String(input.name ?? '').trim();
  const sku = String(input.sku ?? '').trim().toUpperCase();
  const categoryId = input.categoryId;
  const subCategory = String(input.subCategory ?? '').trim();
  const packSize = String(input.packSize ?? '1pc').trim();
  const offer: OfferType =
    input.offer === '1+1' || input.offer === '1+2' || input.offer === 'Single'
      ? input.offer
      : 'Single';
  const price = Math.round(Number(input.price));
  const bv = Math.max(0, Math.round(Number(input.bv) || 0));
  const rawImages = Array.isArray(input.images)
    ? input.images.map((u) => String(u ?? '').trim()).filter(Boolean)
    : [];
  const cleanImages = rawImages.length > 0 ? rawImages : [String(input.image ?? '').trim()].filter(Boolean);
  const image = cleanImages[0] ?? '';

  if (name.length < 2) throw new Error('Product name must be at least 2 characters.');
  if (sku.length < 2) throw new Error('SKU is required.');
  if (!(categoryId in CATEGORY_LABELS_MAP)) {
    throw new Error('Please choose a valid category.');
  }
  if (!subCategory) throw new Error('Sub-category is required.');
  if (!Number.isFinite(price) || price <= 0 || price > 500000) {
    throw new Error('Price must be between ₹1 and ₹5,00,000.');
  }
  if (cleanImages.length === 0 || cleanImages.some((u) => !isSafeMediaUrl(u))) {
    throw new Error('Please upload a valid photo from your gallery or provide an https:// image link.');
  }

  let discountPrice: number | null = null;
  if (
    input.discountPrice !== undefined &&
    input.discountPrice !== null &&
    String(input.discountPrice).trim() !== ''
  ) {
    const parsedDiscount = Math.round(Number(input.discountPrice));
    if (!Number.isFinite(parsedDiscount) || parsedDiscount < 0 || parsedDiscount >= price) {
      throw new Error('Discount price must be less than the regular price.');
    }
    discountPrice = parsedDiscount > 0 ? parsedDiscount : null;
  }

  let stockQuantity: number | null = null;
  if (
    input.stockQuantity !== undefined &&
    input.stockQuantity !== null &&
    String(input.stockQuantity).trim() !== ''
  ) {
    const parsedStock = Math.round(Number(input.stockQuantity));
    if (!Number.isFinite(parsedStock) || parsedStock < 0) {
      throw new Error('Stock quantity cannot be negative.');
    }
    stockQuantity = parsedStock;
  }

  const isActive = input.isActive !== false;
  const effectiveInStock =
    input.inStock !== false && (stockQuantity === null || stockQuantity > 0);

  const categoryLabel = CATEGORY_LABELS_MAP[categoryId];
  const offerLabel = offer === 'Single' ? 'Single Pack' : `${offer} Offer`;
  const shortDescription =
    String(input.shortDescription ?? '').trim() ||
    `SKU ${sku} · ${subCategory} · ${packSize} · ${offerLabel}${bv > 0 ? ` · ${bv} BV` : ''}.`;
  const details =
    String(input.details ?? '').trim() ||
    `Official SHPL catalogue product (${sku}) under ${categoryLabel} — ${subCategory}. Supplied fresh through Murari Essentials Authorised Store.`;
  const imageAlt = String(input.imageAlt ?? '').trim() || `${name} — ${categoryLabel}`;
  const slug = buildProductSlug(sku, name);

  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();

  const corePayload = {
    sku,
    slug,
    name,
    category_id: categoryId,
    category_label: categoryLabel,
    sub_category: subCategory,
    offer,
    pack_size: packSize,
    price,
    bv,
    featured: Boolean(input.featured),
    in_stock: effectiveInStock,
    image,
    image_alt: imageAlt,
    short_description: shortDescription,
    details,
  };

  const extendedPayload = {
    ...corePayload,
    discount_price: discountPrice,
    stock_quantity: stockQuantity,
    images: cleanImages,
    is_active: isActive,
    is_featured: Boolean(input.featured),
    description: details,
  };

  if (existingId) {
    let { data, error } = await supabase
      .from('products')
      .update({
        ...extendedPayload,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingId)
      .select('*')
      .maybeSingle();

    if (error && isMissingColumnError(error)) {
      const retry = await supabase
        .from('products')
        .update({
          ...corePayload,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existingId)
        .select('*')
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      if (error.code === '23505') {
        throw new Error('A product with this SKU already exists.', { cause: error });
      }
      throw new Error('Failed to save product.', { cause: error });
    }
    if (!data) throw new Error('Product not found.');
    return mapProductRow(data as DbProductRow);
  }

  const { data: maxRows } = await supabase
    .from('products')
    .select('sl_no')
    .order('sl_no', { ascending: false })
    .limit(1);
  const nextSlNo = Math.max(324, Number(maxRows?.[0]?.sl_no ?? 0)) + 1;
  const newId =
    input.id && /^[a-z0-9-]+$/i.test(input.id)
      ? input.id
      : `shpl-${sku.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

  let { data, error } = await supabase
    .from('products')
    .insert({
      id: newId,
      sl_no: nextSlNo,
      ...extendedPayload,
    })
    .select('*')
    .single();

  if (error && isMissingColumnError(error)) {
    const retry = await supabase
      .from('products')
      .insert({
        id: newId,
        sl_no: nextSlNo,
        ...corePayload,
      })
      .select('*')
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    if (error.code === '23505') {
      throw new Error('A product with this SKU already exists.', { cause: error });
    }
    console.error('Supabase error in sbUpsertAdminProduct:', error);
    throw new Error('Failed to save product.', { cause: error });
  }
  return mapProductRow(data as DbProductRow);
}

export async function sbToggleAdminProductActive(
  id: string,
  isActive: boolean
): Promise<Product> {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .update({ is_active: Boolean(isActive), updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) {
    if (isMissingColumnError(error)) {
      throw new Error(
        'Please run supabase/live_sync_schema.sql in Supabase SQL Editor to enable hiding/showing products.'
      );
    }
    throw new Error('Failed to update product visibility.', { cause: error });
  }
  if (!data) throw new Error('Product not found.');
  return mapProductRow(data as DbProductRow);
}

export async function sbDeleteAdminProduct(id: string): Promise<void> {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) {
    throw new Error('Failed to delete product.', { cause: error });
  }
  if (!data || data.length === 0) {
    throw new Error('Product not found.');
  }
}

export async function sbBulkDeleteAdminProducts(ids: string[]): Promise<number> {
  const cleanIds = Array.from(
    new Set(ids.map((id) => String(id ?? '').trim()).filter(Boolean))
  );
  if (cleanIds.length === 0) return 0;
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .delete()
    .in('id', cleanIds)
    .select('id');
  if (error) {
    throw new Error('Failed to delete selected products.', { cause: error });
  }
  return data?.length ?? 0;
}

export async function sbDeleteAllAdminProducts(): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('products').delete().neq('id', '');
  if (error) {
    throw new Error('Failed to delete all products.', { cause: error });
  }
}

export async function sbRestoreDefaultCatalogProducts(): Promise<number> {
  const supabase = getSupabaseAdmin();
  const rows = PRODUCTS.map((p) => ({
    id: p.id,
    sl_no: p.slNo,
    sku: p.sku,
    slug: p.slug,
    name: p.name,
    category_id: p.categoryId,
    category_label: p.categoryLabel,
    sub_category: p.subCategory,
    offer: p.offer,
    pack_size: p.variants[0]?.label ?? '1pc',
    price: p.variants[0]?.price ?? 0,
    bv: p.bv,
    featured: p.featured,
    in_stock: p.inStock,
    image: p.image,
    image_alt: p.imageAlt,
    short_description: p.shortDescription,
    details: p.details,
  }));

  const chunkSize = 80;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const { error } = await supabase
      .from('products')
      .upsert(rows.slice(i, i + chunkSize), {
        onConflict: 'id',
        ignoreDuplicates: true,
      });
    if (error) {
      console.error('Supabase error in sbRestoreDefaultCatalogProducts:', error);
      throw new Error('Failed to restore default catalog products.', { cause: error });
    }
  }
  return rows.length;
}

export async function sbUpsertAdminCampaign(
  input: Partial<CampaignPost>,
  existingId?: string
): Promise<CampaignPost> {
  const title = String(input.title ?? '').trim();
  const ribbon = String(input.ribbon ?? '').trim();
  const offerTag = String(input.offerTag ?? '').trim();
  const tagline = String(input.tagline ?? '').trim();
  const date = String(input.date ?? '').trim();
  const ctaLabel = String(input.ctaLabel ?? 'Shop Now').trim();
  const image = String(input.image ?? '').trim();
  const imageAlt = String(input.imageAlt ?? '').trim() || title;
  const category = (input.category ?? 'all') as CategoryId;
  const searchKeyword = String(input.searchKeyword ?? '').trim();
  const sortOrder = Math.max(0, Math.round(Number(input.sortOrder ?? 0)));

  if (!title || !ribbon || !tagline || !ctaLabel) {
    throw new Error('Title, ribbon, tagline, and CTA label are required.');
  }
  if (!isSafeMediaUrl(image)) {
    throw new Error('Please choose a valid image preset or https:// URL.');
  }

  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const payload = {
    ribbon,
    offer_tag: offerTag || 'Featured',
    title,
    tagline,
    date:
      date ||
      new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      }),
    cta_label: ctaLabel,
    image,
    image_alt: imageAlt,
    category,
    search_keyword: searchKeyword,
    sort_order: sortOrder,
    updated_at: new Date().toISOString(),
  };

  if (existingId) {
    const { data, error } = await supabase
      .from('campaigns')
      .update(payload)
      .eq('id', existingId)
      .select('*')
      .maybeSingle();
    if (error) throw new Error('Failed to save campaign post.', { cause: error });
    if (!data) throw new Error('Campaign not found.');
    return mapCampaignRow(data as DbCampaignRow);
  }

  const { data, error } = await supabase
    .from('campaigns')
    .insert({ id: `post-${Date.now().toString(36)}`, ...payload })
    .select('*')
    .single();
  if (error) throw new Error('Failed to save campaign post.', { cause: error });
  return mapCampaignRow(data as DbCampaignRow);
}

export async function sbDeleteAdminCampaign(id: string): Promise<void> {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('campaigns')
    .delete()
    .eq('id', id)
    .select('id');
  if (error) throw new Error('Failed to delete campaign post.', { cause: error });
  if (!data || data.length === 0) throw new Error('Campaign not found.');
}

export async function sbCreateCustomerOrder(
  payload: CreateOrderPayload
): Promise<OrderRecord> {
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const addressErrors = validateShippingAddress(payload.address);
  if (Object.keys(addressErrors).length > 0) {
    const firstMsg = Object.values(addressErrors)[0];
    throw new Error(firstMsg || 'Please verify delivery address fields.');
  }

  const paymentMethod: PaymentMethod =
    payload.paymentMethod === 'upi' || payload.paymentMethod === 'card'
      ? payload.paymentMethod
      : 'cod';

  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();

  const productIds = Array.from(
    new Set(payload.items.map((item) => String(item.productId)))
  );
  const { data: dbProducts, error: prodErr } = await supabase
    .from('products')
    .select('*')
    .in('id', productIds);
  if (prodErr) throw new Error('Failed to verify cart items.', { cause: prodErr });

  const productById = new Map(
    ((dbProducts as DbProductRow[]) ?? []).map((p) => [p.id, p])
  );
  const verifiedCart: CartItem[] = [];

  for (const line of payload.items) {
    const qty = Math.min(99, Math.max(1, Math.round(Number(line.quantity) || 1)));
    const dbProd = productById.get(String(line.productId));
    if (!dbProd) {
      throw new Error('One or more items in your cart are no longer available.');
    }
    if (!dbProd.in_stock || dbProd.is_active === false || (typeof dbProd.stock_quantity === 'number' && dbProd.stock_quantity <= 0)) {
      throw new Error(`${dbProd.name} is currently out of stock.`);
    }
    const effectivePrice =
      typeof dbProd.discount_price === 'number' &&
      dbProd.discount_price > 0 &&
      dbProd.discount_price < dbProd.price
        ? dbProd.discount_price
        : dbProd.price;
    verifiedCart.push({
      productId: dbProd.id,
      variantId: `${dbProd.sku.toLowerCase()}-default`,
      sku: dbProd.sku,
      name: dbProd.name,
      variantLabel: dbProd.pack_size,
      unitPrice: effectivePrice,
      bv: dbProd.bv,
      image: (Array.isArray(dbProd.images) && dbProd.images[0]) || dbProd.image,
      quantity: qty,
    });
  }

  const settings = await sbGetAdminSettings();
  const totals = calculateOrderTotals(
    verifiedCart,
    payload.promoCode ?? '',
    paymentMethod,
    {
      freeShippingThreshold: settings.freeShippingThreshold,
      standardShippingFee: settings.standardShippingFee,
      promoCodes: settings.promoCodes,
    }
  );

  const randomPart = Math.floor(1000 + Math.random() * 8999);
  const orderId = `ME-${randomPart}`;
  const createdAt = new Date().toISOString();

  const cleanAddress: ShippingAddress = {
    fullName: payload.address.fullName.trim(),
    phone: payload.address.phone.replace(/\D/g, ''),
    email: payload.address.email.trim(),
    addressLine: payload.address.addressLine.trim(),
    city: payload.address.city.trim(),
    state: payload.address.state.trim(),
    postalCode: payload.address.postalCode.trim(),
    notes: payload.address.notes?.trim() || '',
  };

  const { data, error } = await supabase
    .from('orders')
    .insert({
      order_id: orderId,
      created_at: createdAt,
      status: 'Order Confirmed',
      payment_method: paymentMethod,
      promo_code: totals.appliedPromoCode ?? '',
      full_name: cleanAddress.fullName,
      phone: cleanAddress.phone,
      email: cleanAddress.email,
      address_line: cleanAddress.addressLine,
      city: cleanAddress.city,
      state: cleanAddress.state,
      postal_code: cleanAddress.postalCode,
      notes: cleanAddress.notes ?? '',
      items: verifiedCart.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        unitPrice: item.unitPrice,
        bv: item.bv,
        quantity: item.quantity,
        image: item.image,
      })),
      totals: {
        subtotal: totals.subtotal,
        discount: totals.discount,
        shippingFee: totals.shippingFee,
        codFee: totals.codFee,
        total: totals.total,
        totalBv: totals.totalBv,
        itemCount: totals.itemCount,
        amountForFreeShipping: totals.amountForFreeShipping,
      },
    })
    .select('*')
    .single();

  if (error) {
    console.error('Supabase error in sbCreateCustomerOrder:', error);
    throw new Error('Failed to place order. Please try again.', { cause: error });
  }
  return mapOrderRow(data as DbOrderRow);
}

export async function sbLookupPublicOrders(query: string): Promise<OrderRecord[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();

  if (/^ME-\d{3,8}$/i.test(trimmed)) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .ilike('order_id', trimmed)
      .order('created_at', { ascending: false });
    if (error) throw new Error('Order lookup failed. Please try again.', { cause: error });
    return ((data as DbOrderRow[]) ?? []).map(mapOrderRow);
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('phone', digits)
      .order('created_at', { ascending: false });
    if (error) throw new Error('Order lookup failed. Please try again.', { cause: error });
    return ((data as DbOrderRow[]) ?? []).map(mapOrderRow);
  }

  return [];
}

export async function sbGetAllAdminOrders(): Promise<OrderRecord[]> {
  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) {
    throw new Error('Failed to load orders.', { cause: error });
  }
  return ((data as DbOrderRow[]) ?? []).map(mapOrderRow);
}

export async function sbUpdateAdminOrderStatus(
  orderId: string,
  status: string
): Promise<OrderRecord> {
  if (!ORDER_STATUS_OPTIONS.includes(status as OrderStatus)) {
    throw new Error('Invalid delivery status selected.');
  }

  await sbEnsureSeededStorefront();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('order_id', orderId)
    .select('*')
    .maybeSingle();

  if (error) throw new Error('Failed to update order status.', { cause: error });
  if (!data) throw new Error('Order not found.');
  return mapOrderRow(data as DbOrderRow);
}
