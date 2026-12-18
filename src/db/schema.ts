import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface StoredPromoCode {
  code: string;
  percent: number;
  maxDiscount: number;
  label: string;
}

export interface StoredOrderItem {
  productId: string;
  sku?: string;
  name: string;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  bv?: number;
  quantity: number;
  image: string;
}

export interface StoredOrderTotals {
  subtotal: number;
  discount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  totalBv: number;
  itemCount: number;
  amountForFreeShipping: number;
}

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  role: text('role').notNull().default('customer'), // 'admin' | 'customer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const storeSettings = pgTable('store_settings', {
  id: text('id').primaryKey(), // 'default'
  storeName: text('store_name').notNull(),
  tagline: text('tagline').notNull(),
  bannerTitle: text('banner_title').notNull(),
  address: text('address').notNull(),
  phones: text('phones').notNull(),
  email: text('email').notNull(),
  hours: text('hours').notNull(),
  officialPortal: text('official_portal').notNull(),
  freeShippingThreshold: integer('free_shipping_threshold').notNull().default(999),
  standardShippingFee: integer('standard_shipping_fee').notNull().default(60),
  aboutIntro: text('about_intro').notNull(),
  shplStory1: text('shpl_story_1').notNull(),
  shplStory2: text('shpl_story_2').notNull(),
  shplFounded: text('shpl_founded').notNull(),
  shplStandards: text('shpl_standards').notNull(),
  adminEmails: jsonb('admin_emails').$type<string[]>().notNull(),
  promoCodes: jsonb('promo_codes').$type<Record<string, StoredPromoCode>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productsTable = pgTable('products', {
  id: text('id').primaryKey(),
  slNo: integer('sl_no').notNull(),
  sku: text('sku').notNull().unique(),
  slug: text('slug').notNull(),
  name: text('name').notNull(),
  categoryId: text('category_id').notNull(),
  categoryLabel: text('category_label').notNull(),
  subCategory: text('sub_category').notNull(),
  offer: text('offer').notNull().default('Single'),
  packSize: text('pack_size').notNull().default('1pc'),
  price: integer('price').notNull(),
  bv: integer('bv').notNull().default(0),
  featured: boolean('featured').notNull().default(false),
  inStock: boolean('in_stock').notNull().default(true),
  image: text('image').notNull(),
  imageAlt: text('image_alt').notNull(),
  shortDescription: text('short_description').notNull(),
  details: text('details').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const campaignsTable = pgTable('campaigns', {
  id: text('id').primaryKey(),
  ribbon: text('ribbon').notNull(),
  offerTag: text('offer_tag').notNull(),
  title: text('title').notNull(),
  tagline: text('tagline').notNull(),
  date: text('date').notNull(),
  ctaLabel: text('cta_label').notNull(),
  image: text('image').notNull(),
  imageAlt: text('image_alt').notNull(),
  category: text('category').notNull(),
  searchKeyword: text('search_keyword').default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ordersTable = pgTable('orders', {
  orderId: text('order_id').primaryKey(),
  createdAt: text('created_at').notNull(),
  status: text('status').notNull().default('Order Confirmed'),
  paymentMethod: text('payment_method').notNull(),
  promoCode: text('promo_code').default(''),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email').default(''),
  addressLine: text('address_line').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  postalCode: text('postal_code').notNull(),
  notes: text('notes').default(''),
  items: jsonb('items').$type<StoredOrderItem[]>().notNull(),
  totals: jsonb('totals').$type<StoredOrderTotals>().notNull(),
});
