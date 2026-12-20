import { asc, desc, eq, ilike, inArray, sql } from 'drizzle-orm';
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
import {
  calculateOrderTotals,
  validateShippingAddress,
  type CartItem,
  type OrderRecord,
  type PaymentMethod,
  type ShippingAddress,
} from '../utils/storeLogic.ts';
import { isSupabaseAdminConfigured } from '../lib/supabaseAdmin.ts';
import { db } from './index.ts';
import {
  campaignsTable,
  ordersTable,
  productsTable,
  storeSettings,
  users,
} from './schema.ts';
import {
  sbBulkDeleteAdminProducts,
  sbCreateCustomerOrder,
  sbDeleteAdminCampaign,
  sbDeleteAdminProduct,
  sbDeleteAllAdminProducts,
  sbEnsureSeededStorefront,
  sbGetAdminSettings,
  sbGetAllAdminOrders,
  sbGetOrCreateUser,
  sbGetStorefrontData,
  sbLookupPublicOrders,
  sbRestoreDefaultCatalogProducts,
  sbToggleAdminProductActive,
  sbUpdateAdminOrderStatus,
  sbUpdateAdminSettings,
  sbUpsertAdminCampaign,
  sbUpsertAdminProduct,
} from './supabaseRepo.ts';

let seedPromise: Promise<void> | null = null;

function toOrderRecord(row: typeof ordersTable.$inferSelect): OrderRecord {
  return {
    orderId: row.orderId,
    createdAt: row.createdAt,
    status: row.status as OrderRecord['status'],
    paymentMethod: row.paymentMethod as PaymentMethod,
    address: {
      fullName: row.fullName,
      phone: row.phone,
      email: row.email ?? '',
      addressLine: row.addressLine,
      city: row.city,
      state: row.state,
      postalCode: row.postalCode,
      notes: row.notes ?? '',
    },
    items: row.items.map((item) => ({
      productId: item.productId,
      variantId: item.variantId,
      sku: item.sku,
      name: item.name,
      variantLabel: item.variantLabel,
      unitPrice: item.unitPrice,
      bv: item.bv,
      image: item.image,
      quantity: item.quantity,
    })),
    totals: {
      ...row.totals,
      appliedPromoCode: row.promoCode || null,
    },
  };
}

function toStoreSettings(row: typeof storeSettings.$inferSelect): StoreSettings {
  return {
    storeName: row.storeName,
    tagline: row.tagline,
    bannerTitle: row.bannerTitle,
    address: row.address,
    phones: row.phones,
    email: row.email,
    hours: row.hours,
    officialPortal: row.officialPortal,
    freeShippingThreshold: row.freeShippingThreshold,
    standardShippingFee: row.standardShippingFee,
    aboutIntro: row.aboutIntro,
    shplStory1: row.shplStory1,
    shplStory2: row.shplStory2,
    shplFounded: row.shplFounded,
    shplStandards: row.shplStandards,
    adminEmails: Array.isArray(row.adminEmails)
      ? row.adminEmails
      : DEFAULT_ADMIN_EMAILS,
    promoCodes: row.promoCodes ?? DEFAULT_STORE_SETTINGS.promoCodes,
  };
}

function toCampaignPost(row: typeof campaignsTable.$inferSelect): CampaignPost {
  return {
    id: row.id,
    ribbon: row.ribbon,
    offerTag: row.offerTag,
    title: row.title,
    tagline: row.tagline,
    date: row.date,
    ctaLabel: row.ctaLabel,
    image: row.image,
    imageAlt: row.imageAlt,
    category: (row.category as CategoryId) || 'all',
    searchKeyword: row.searchKeyword ?? '',
    sortOrder: row.sortOrder,
  };
}

export async function ensureSeededStorefront(): Promise<void> {
  if (isSupabaseAdminConfigured()) return sbEnsureSeededStorefront();
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const existingSettings = await db
        .select({ id: storeSettings.id })
        .from(storeSettings)
        .where(eq(storeSettings.id, 'default'))
        .limit(1);

      if (existingSettings.length === 0) {
        await db
          .insert(storeSettings)
          .values({
            id: 'default',
            ...DEFAULT_STORE_SETTINGS,
          })
          .onConflictDoNothing();

        await restoreDefaultCatalogProducts();
      }

      const existingCampaigns = await db
        .select({ id: campaignsTable.id })
        .from(campaignsTable)
        .limit(1);

      if (existingCampaigns.length === 0) {
        await db
          .insert(campaignsTable)
          .values(
            DEFAULT_CAMPAIGNS.map((c) => ({
              id: c.id,
              ribbon: c.ribbon,
              offerTag: c.offerTag,
              title: c.title,
              tagline: c.tagline,
              date: c.date,
              ctaLabel: c.ctaLabel,
              image: c.image,
              imageAlt: c.imageAlt,
              category: c.category,
              searchKeyword: c.searchKeyword ?? '',
              sortOrder: c.sortOrder,
            }))
          )
          .onConflictDoNothing();
      }
    } catch (error) {
      seedPromise = null;
      throw error;
    }
  })();

  return seedPromise;
}

export async function getOrCreateUser(uid: string, email: string) {
  if (isSupabaseAdminConfigured()) return sbGetOrCreateUser(uid, email);
  try {
    await ensureSeededStorefront();
    const [settingsRow] = await db
      .select({ adminEmails: storeSettings.adminEmails })
      .from(storeSettings)
      .where(eq(storeSettings.id, 'default'))
      .limit(1);

    const configuredAdmins = Array.isArray(settingsRow?.adminEmails)
      ? settingsRow.adminEmails.map(normalizeEmail)
      : DEFAULT_ADMIN_EMAILS;

    const normalized = normalizeEmail(email);
    const isAdmin =
      normalized === normalizeEmail(PRIMARY_OWNER_EMAIL) ||
      configuredAdmins.includes(normalized);
    const role = isAdmin ? 'admin' : 'customer';

    const [upserted] = await db
      .insert(users)
      .values({ uid, email: normalized, role })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email: normalized, role },
      })
      .returning();

    return upserted;
  } catch (error) {
    console.error('Database error in getOrCreateUser:', error);
    throw new Error('Failed to verify account access.', { cause: error });
  }
}

export async function getStorefrontData(options?: {
  includeHidden?: boolean;
}): Promise<{
  settings: StoreSettings;
  products: Product[];
  campaigns: CampaignPost[];
}> {
  if (isSupabaseAdminConfigured()) return sbGetStorefrontData(options);
  try {
    await ensureSeededStorefront();

    const [settingsRows, productRows, campaignRows] = await Promise.all([
      db
        .select()
        .from(storeSettings)
        .where(eq(storeSettings.id, 'default'))
        .limit(1),
      db.select().from(productsTable).orderBy(asc(productsTable.slNo)),
      db.select().from(campaignsTable).orderBy(asc(campaignsTable.sortOrder)),
    ]);

    const settings = settingsRows[0]
      ? toStoreSettings(settingsRows[0])
      : DEFAULT_STORE_SETTINGS;

    // Never leak adminEmails list publicly
    const publicSettings: StoreSettings = {
      ...settings,
      adminEmails: [],
    };

    return {
      settings: publicSettings,
      products: productRows.map(rowToProduct),
      campaigns: campaignRows.map(toCampaignPost),
    };
  } catch (error) {
    console.error('Database error in getStorefrontData:', error);
    throw new Error('Database query failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function getAdminSettings(): Promise<StoreSettings> {
  if (isSupabaseAdminConfigured()) return sbGetAdminSettings();
  try {
    await ensureSeededStorefront();
    const [row] = await db
      .select()
      .from(storeSettings)
      .where(eq(storeSettings.id, 'default'))
      .limit(1);
    return row ? toStoreSettings(row) : DEFAULT_STORE_SETTINGS;
  } catch (error) {
    console.error('Database error in getAdminSettings:', error);
    throw new Error('Failed to load store settings.', { cause: error });
  }
}

export async function updateAdminSettings(
  input: Partial<StoreSettings>
): Promise<StoreSettings> {
  if (isSupabaseAdminConfigured()) return sbUpdateAdminSettings(input);
  try {
    await ensureSeededStorefront();
    const current = await getAdminSettings();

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

    const aboutIntro = String(input.aboutIntro ?? current.aboutIntro).trim();
    const shplStory1 = String(input.shplStory1 ?? current.shplStory1).trim();
    const shplStory2 = String(input.shplStory2 ?? current.shplStory2).trim();
    const shplFounded = String(input.shplFounded ?? current.shplFounded).trim();
    const shplStandards = String(input.shplStandards ?? current.shplStandards).trim();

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
      const label =
        String(rule.label || `${percent}% off (up to ₹${maxDiscount})`).trim();
      nextPromoCodes[code] = { code, percent, maxDiscount, label };
    }

    const [updated] = await db
      .update(storeSettings)
      .set({
        storeName,
        tagline,
        bannerTitle,
        address,
        phones,
        email,
        hours,
        officialPortal,
        freeShippingThreshold,
        standardShippingFee,
        aboutIntro,
        shplStory1,
        shplStory2,
        shplFounded,
        shplStandards,
        adminEmails: cleanedAdmins,
        promoCodes: nextPromoCodes,
        updatedAt: new Date(),
      })
      .where(eq(storeSettings.id, 'default'))
      .returning();

    return toStoreSettings(updated);
  } catch (error) {
    console.error('Database error in updateAdminSettings:', error);
    if (error instanceof Error && !error.message.includes('Database')) {
      throw error;
    }
    throw new Error('Failed to save store settings.', { cause: error });
  }
}

export interface ProductUpsertInput {
  id?: string;
  name: string;
  sku: string;
  categoryId: Exclude<CategoryId, 'all'>;
  subCategory: string;
  packSize: string;
  offer: OfferType;
  price: number;
  discountPrice?: number | null;
  stockQuantity?: number | null;
  bv: number;
  featured: boolean;
  inStock: boolean;
  isActive?: boolean;
  image: string;
  images?: string[];
  imageAlt?: string;
  shortDescription?: string;
  details?: string;
}

export async function upsertAdminProduct(
  input: ProductUpsertInput,
  existingId?: string
): Promise<Product> {
  if (isSupabaseAdminConfigured()) return sbUpsertAdminProduct(input, existingId);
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
  const image = String(input.image ?? '').trim();

  if (name.length < 2) throw new Error('Product name must be at least 2 characters.');
  if (sku.length < 2) throw new Error('SKU is required.');
  if (!(categoryId in CATEGORY_LABELS_MAP)) {
    throw new Error('Please choose a valid category.');
  }
  if (!subCategory) throw new Error('Sub-category is required.');
  if (!Number.isFinite(price) || price <= 0 || price > 500000) {
    throw new Error('Price must be between ₹1 and ₹5,00,000.');
  }
  if (!isSafeMediaUrl(image)) {
    throw new Error('Please choose a valid image preset or https:// image URL.');
  }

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

  try {
    await ensureSeededStorefront();

    if (existingId) {
      const [updated] = await db
        .update(productsTable)
        .set({
          sku,
          slug,
          name,
          categoryId,
          categoryLabel,
          subCategory,
          offer,
          packSize,
          price,
          bv,
          featured: Boolean(input.featured),
          inStock: input.inStock !== false,
          image,
          imageAlt,
          shortDescription,
          details,
          updatedAt: new Date(),
        })
        .where(eq(productsTable.id, existingId))
        .returning();

      if (!updated) throw new Error('Product not found.');
      return rowToProduct(updated);
    }

    const [maxRow] = await db
      .select({ maxSl: sql<number>`coalesce(max(${productsTable.slNo}), 0)` })
      .from(productsTable);
    const nextSlNo = Number(maxRow?.maxSl ?? 0) + 1;
    const newId =
      input.id && /^[a-z0-9-]+$/i.test(input.id)
        ? input.id
        : `shpl-${sku.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

    const [inserted] = await db
      .insert(productsTable)
      .values({
        id: newId,
        slNo: nextSlNo,
        sku,
        slug,
        name,
        categoryId,
        categoryLabel,
        subCategory,
        offer,
        packSize,
        price,
        bv,
        featured: Boolean(input.featured),
        inStock: input.inStock !== false,
        image,
        imageAlt,
        shortDescription,
        details,
      })
      .returning();

    return rowToProduct(inserted);
  } catch (error) {
    console.error('Database error in upsertAdminProduct:', error);
    const pgCode = (error as { code?: string })?.code;
    if (pgCode === '23505') {
      throw new Error('A product with this SKU already exists.', { cause: error });
    }
    if (error instanceof Error && error.message === 'Product not found.') {
      throw error;
    }
    throw new Error('Failed to save product.', { cause: error });
  }
}

export async function toggleAdminProductActive(
  id: string,
  isActive: boolean
): Promise<Product> {
  if (isSupabaseAdminConfigured()) return sbToggleAdminProductActive(id, isActive);
  throw new Error('Product visibility toggle requires Supabase.');
}

export async function bulkDeleteAdminProducts(ids: string[]): Promise<number> {
  if (isSupabaseAdminConfigured()) return sbBulkDeleteAdminProducts(ids);
  const cleanIds = Array.from(
    new Set(ids.map((id) => String(id ?? '').trim()).filter(Boolean))
  );
  if (cleanIds.length === 0) return 0;
  try {
    await ensureSeededStorefront();
    const deleted = await db
      .delete(productsTable)
      .where(inArray(productsTable.id, cleanIds))
      .returning({ id: productsTable.id });
    return deleted.length;
  } catch (error) {
    console.error('Database error in bulkDeleteAdminProducts:', error);
    throw new Error('Failed to delete selected products.', { cause: error });
  }
}

export async function deleteAdminProduct(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) return sbDeleteAdminProduct(id);
  try {
    await ensureSeededStorefront();
    const deleted = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    if (deleted.length === 0) {
      throw new Error('Product not found.');
    }
  } catch (error) {
    console.error('Database error in deleteAdminProduct:', error);
    if (error instanceof Error && error.message === 'Product not found.') {
      throw error;
    }
    throw new Error('Failed to delete product.', { cause: error });
  }
}

export async function deleteAllAdminProducts(): Promise<void> {
  if (isSupabaseAdminConfigured()) return sbDeleteAllAdminProducts();
  try {
    await db.delete(productsTable);
  } catch (error) {
    console.error('Database error in deleteAllAdminProducts:', error);
    throw new Error('Failed to delete all products.', { cause: error });
  }
}

export async function restoreDefaultCatalogProducts(): Promise<number> {
  if (isSupabaseAdminConfigured()) return sbRestoreDefaultCatalogProducts();
  try {
    const rows = PRODUCTS.map((p) => ({
      id: p.id,
      slNo: p.slNo,
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      categoryId: p.categoryId,
      categoryLabel: p.categoryLabel,
      subCategory: p.subCategory,
      offer: p.offer,
      packSize: p.variants[0]?.label ?? '1pc',
      price: p.variants[0]?.price ?? 0,
      bv: p.bv,
      featured: p.featured,
      inStock: p.inStock,
      image: p.image,
      imageAlt: p.imageAlt,
      shortDescription: p.shortDescription,
      details: p.details,
    }));

    const chunkSize = 80;
    for (let i = 0; i < rows.length; i += chunkSize) {
      await db
        .insert(productsTable)
        .values(rows.slice(i, i + chunkSize))
        .onConflictDoNothing();
    }

    return rows.length;
  } catch (error) {
    console.error('Database error in restoreDefaultCatalogProducts:', error);
    throw new Error('Failed to restore default catalog products.', { cause: error });
  }
}

export async function upsertAdminCampaign(
  input: Partial<CampaignPost>,
  existingId?: string
): Promise<CampaignPost> {
  if (isSupabaseAdminConfigured()) return sbUpsertAdminCampaign(input, existingId);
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

  try {
    await ensureSeededStorefront();

    if (existingId) {
      const [updated] = await db
        .update(campaignsTable)
        .set({
          ribbon,
          offerTag: offerTag || 'Featured',
          title,
          tagline,
          date: date || new Date().toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
          ctaLabel,
          image,
          imageAlt,
          category,
          searchKeyword,
          sortOrder,
          updatedAt: new Date(),
        })
        .where(eq(campaignsTable.id, existingId))
        .returning();
      if (!updated) throw new Error('Campaign not found.');
      return toCampaignPost(updated);
    }

    const newId = `post-${Date.now().toString(36)}`;
    const [inserted] = await db
      .insert(campaignsTable)
      .values({
        id: newId,
        ribbon,
        offerTag: offerTag || 'Featured',
        title,
        tagline,
        date:
          date ||
          new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
            year: 'numeric',
          }),
        ctaLabel,
        image,
        imageAlt,
        category,
        searchKeyword,
        sortOrder,
      })
      .returning();

    return toCampaignPost(inserted);
  } catch (error) {
    console.error('Database error in upsertAdminCampaign:', error);
    if (error instanceof Error && error.message === 'Campaign not found.') {
      throw error;
    }
    throw new Error('Failed to save campaign post.', { cause: error });
  }
}

export async function deleteAdminCampaign(id: string): Promise<void> {
  if (isSupabaseAdminConfigured()) return sbDeleteAdminCampaign(id);
  try {
    await ensureSeededStorefront();
    const deleted = await db
      .delete(campaignsTable)
      .where(eq(campaignsTable.id, id))
      .returning({ id: campaignsTable.id });
    if (deleted.length === 0) throw new Error('Campaign not found.');
  } catch (error) {
    console.error('Database error in deleteAdminCampaign:', error);
    if (error instanceof Error && error.message === 'Campaign not found.') {
      throw error;
    }
    throw new Error('Failed to delete campaign post.', { cause: error });
  }
}

export interface CreateOrderPayload {
  items: { productId: string; quantity: number }[];
  address: ShippingAddress;
  paymentMethod: PaymentMethod;
  promoCode?: string;
}

export async function createCustomerOrder(
  payload: CreateOrderPayload
): Promise<OrderRecord> {
  if (isSupabaseAdminConfigured()) return sbCreateCustomerOrder(payload);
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

  try {
    await ensureSeededStorefront();

    const productIds = Array.from(
      new Set(payload.items.map((item) => String(item.productId)))
    );
    const dbProducts = await db
      .select()
      .from(productsTable)
      .where(inArray(productsTable.id, productIds));

    const productById = new Map(dbProducts.map((p) => [p.id, p]));
    const verifiedCart: CartItem[] = [];

    for (const line of payload.items) {
      const qty = Math.min(99, Math.max(1, Math.round(Number(line.quantity) || 1)));
      const dbProd = productById.get(String(line.productId));
      if (!dbProd) {
        throw new Error('One or more items in your cart are no longer available.');
      }
      if (!dbProd.inStock) {
        throw new Error(`${dbProd.name} is currently out of stock.`);
      }
      verifiedCart.push({
        productId: dbProd.id,
        variantId: `${dbProd.sku.toLowerCase()}-default`,
        sku: dbProd.sku,
        name: dbProd.name,
        variantLabel: dbProd.packSize,
        unitPrice: dbProd.price,
        bv: dbProd.bv,
        image: dbProd.image,
        quantity: qty,
      });
    }

    const settings = await getAdminSettings();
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

    const now = new Date();
    const randomPart = Math.floor(1000 + Math.random() * 8999);
    const orderId = `ME-${randomPart}`;
    const createdAt = now.toISOString();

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

    const [inserted] = await db
      .insert(ordersTable)
      .values({
        orderId,
        createdAt,
        status: 'Order Confirmed',
        paymentMethod,
        promoCode: totals.appliedPromoCode ?? '',
        fullName: cleanAddress.fullName,
        phone: cleanAddress.phone,
        email: cleanAddress.email,
        addressLine: cleanAddress.addressLine,
        city: cleanAddress.city,
        state: cleanAddress.state,
        postalCode: cleanAddress.postalCode,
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
      .returning();

    return toOrderRecord(inserted);
  } catch (error) {
    console.error('Database error in createCustomerOrder:', error);
    if (error instanceof Error && !error.message.includes('Database')) {
      throw error;
    }
    throw new Error('Failed to place order. Please try again.', { cause: error });
  }
}

export async function lookupPublicOrders(query: string): Promise<OrderRecord[]> {
  if (isSupabaseAdminConfigured()) return sbLookupPublicOrders(query);
  const trimmed = query.trim();
  if (!trimmed) return [];

  try {
    await ensureSeededStorefront();

    if (/^ME-\d{3,8}$/i.test(trimmed)) {
      const rows = await db
        .select()
        .from(ordersTable)
        .where(ilike(ordersTable.orderId, trimmed))
        .orderBy(desc(ordersTable.createdAt));
      return rows.map(toOrderRecord);
    }

    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 10) {
      const rows = await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.phone, digits))
        .orderBy(desc(ordersTable.createdAt));
      return rows.map(toOrderRecord);
    }

    return [];
  } catch (error) {
    console.error('Database error in lookupPublicOrders:', error);
    throw new Error('Order lookup failed. Please try again.', { cause: error });
  }
}

export async function getAllAdminOrders(): Promise<OrderRecord[]> {
  if (isSupabaseAdminConfigured()) return sbGetAllAdminOrders();
  try {
    await ensureSeededStorefront();
    const rows = await db
      .select()
      .from(ordersTable)
      .orderBy(desc(ordersTable.createdAt));
    return rows.map(toOrderRecord);
  } catch (error) {
    console.error('Database error in getAllAdminOrders:', error);
    throw new Error('Failed to load orders.', { cause: error });
  }
}

export async function updateAdminOrderStatus(
  orderId: string,
  status: string
): Promise<OrderRecord> {
  if (isSupabaseAdminConfigured()) return sbUpdateAdminOrderStatus(orderId, status);
  if (!ORDER_STATUS_OPTIONS.includes(status as OrderStatus)) {
    throw new Error('Invalid delivery status selected.');
  }

  try {
    await ensureSeededStorefront();
    const [updated] = await db
      .update(ordersTable)
      .set({ status })
      .where(eq(ordersTable.orderId, orderId))
      .returning();

    if (!updated) throw new Error('Order not found.');
    return toOrderRecord(updated);
  } catch (error) {
    console.error('Database error in updateAdminOrderStatus:', error);
    if (error instanceof Error && error.message === 'Order not found.') {
      throw error;
    }
    throw new Error('Failed to update order status.', { cause: error });
  }
}
