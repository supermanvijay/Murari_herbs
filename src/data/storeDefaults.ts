import type { CategoryId, OfferType, Product } from './catalog';

export interface PromoCodeRule {
  code: string;
  percent: number;
  maxDiscount: number;
  label: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  bannerTitle: string;
  address: string;
  phones: string;
  email: string;
  hours: string;
  officialPortal: string;
  freeShippingThreshold: number;
  standardShippingFee: number;
  aboutIntro: string;
  shplStory1: string;
  shplStory2: string;
  shplFounded: string;
  shplStandards: string;
  adminEmails: string[];
  promoCodes: Record<string, PromoCodeRule>;
}

export interface CampaignPost {
  id: string;
  ribbon: string;
  offerTag: string;
  title: string;
  tagline: string;
  date: string;
  ctaLabel: string;
  image: string;
  imageAlt: string;
  category: CategoryId;
  searchKeyword?: string;
  sortOrder: number;
}

export const ORDER_STATUS_OPTIONS = [
  'Order Confirmed',
  'Packed at Tuni Store',
  'Out for Delivery',
  'Delivered',
  'pending',
  'confirmed',
  'shipped',
  'delivered',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUS_OPTIONS)[number];

export const PRIMARY_OWNER_EMAIL = 'vijaypanduri647@gmail.com';
export const DEFAULT_ADMIN_EMAILS: string[] = [PRIMARY_OWNER_EMAIL];

export const CATEGORY_LABELS_MAP: Record<Exclude<CategoryId, 'all'>, string> = {
  wellness: 'Health & Wellness',
  'personal-care': 'Personal Care',
  'home-care': 'Home Care',
  'agro-care': 'Agro Care',
  'animal-care': 'Animal Care',
  'kitchen-care': 'Kitchen Care',
  'baby-care': 'Baby Care',
  lifestyle: 'Lifestyle Products',
  'promotional-tools': 'Business Promotional Tools',
};

export const STORE_IMAGE_PRESETS: { label: string; path: string }[] = [
  {
    label: 'Health & Wellness (Amber Apothecary)',
    path: '/src/assets/images/apothecary_herbal_wellness_1797419627918.jpg',
  },
  {
    label: 'Personal Care (Botanical Serum)',
    path: '/src/assets/images/apothecary_personal_care_1797419629337.jpg',
  },
  {
    label: 'Home Care (Eco Surface Care)',
    path: '/src/assets/images/apothecary_home_care_1797419628426.jpg',
  },
  {
    label: 'Agro Care (Organic Soil & Herb)',
    path: '/src/assets/images/apothecary_agro_care_1797419627049.jpg',
  },
  {
    label: 'Baby Care (Gentle Chamomile)',
    path: '/src/assets/images/apothecary_baby_care_1797419630492.jpg',
  },
  {
    label: 'Lifestyle (Jute Bag & Tumbler)',
    path: '/src/assets/images/apothecary_lifestyle_1797419639784.jpg',
  },
  {
    label: 'Raw Forest Honey',
    path: '/src/assets/images/prod_raw_forest_honey_1797413986914.jpg',
  },
  {
    label: 'Cold-Pressed Oils & Spices',
    path: '/src/assets/images/prod_cold_pressed_oils_1797413988757.jpg',
  },
  {
    label: 'Grains & Animal Nutrition',
    path: '/src/assets/images/prod_organic_millets_grain_1797413988377.jpg',
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Murari Essentials',
  tagline: 'Saarvasri Herbs Pvt. Ltd. Authorised Store',
  bannerTitle: 'Shop With Category',
  address: 'Opposite SRI RAMA Movie Theatre, Tuni, Andhra Pradesh — 533401',
  phones: '8886841902 | 9347179839',
  email: 'care@murarisessentials.store',
  hours: 'Mon – Sat · 9:00 AM – 8:00 PM',
  officialPortal: 'www.saarvasri.com',
  freeShippingThreshold: 999,
  standardShippingFee: 60,
  aboutIntro:
    'Genuine Ayurvedic, herbal wellness, and everyday household products from Saarvasri Herbs Private Limited (SHPL), supplied directly through our authorised Tuni storefront with transparent pricing and full Business Volume (BV).',
  shplStory1:
    'Saarvasri Herbs Private Limited (SHPL) is an Indian health, wellness, and natural lifestyle company established in September 2013 in Kolkata, West Bengal, expanding into a nationwide direct-selling network in May 2018. Built around a simple mission of delivering chemical-free, pesticide-free formulations rooted in Ayurveda and modern research, SHPL offers everyday family essentials at honest prices.',
  shplStory2:
    'With regional hubs across New Delhi, Kolkata (VIP Road, Kaikhali), Mumbai, Bengaluru, and branches nationwide, SHPL combines traditional botanical extracts with modern quality management so households across India receive authentic, consistent formulations.',
  shplFounded: 'Since 2013',
  shplStandards: 'ISO · GMP · FSSAI',
  adminEmails: DEFAULT_ADMIN_EMAILS,
  promoCodes: {
    ORGANIC10: {
      code: 'ORGANIC10',
      percent: 10,
      maxDiscount: 250,
      label: '10% off (up to ₹250)',
    },
    WELCOME50: {
      code: 'WELCOME50',
      percent: 5,
      maxDiscount: 150,
      label: '5% welcome savings (up to ₹150)',
    },
  },
};

export const DEFAULT_CAMPAIGNS: CampaignPost[] = [
  {
    id: 'post-tulsi-honey',
    ribbon: 'Daily Wellness Spotlight',
    offerTag: 'Pure Harvest',
    title: 'Daily Honey & Herbal Wellness Guide',
    tagline:
      'Pure wildflower honey & traditional Saarvasri extracts crafted for daily immunity and morning vitality.',
    date: 'Nov 12, 2026',
    ctaLabel: 'Shop Honey & Care',
    image: '/src/assets/images/prod_raw_forest_honey_1797413986914.jpg',
    imageAlt: 'Raw forest honey jar surrounded by fresh herbs and wooden dipper',
    category: 'kitchen-care',
    searchKeyword: 'Honey',
    sortOrder: 0,
  },
  {
    id: 'post-ayurvedic-capsules',
    ribbon: '1+1 Value Bundle',
    offerTag: 'Double Pack',
    title: 'Understanding 1+1 Wellness Bundles',
    tagline:
      'Get double packs on select SHPL capsules, drops, and syrups—higher family savings with full BV.',
    date: 'Nov 08, 2026',
    ctaLabel: 'Explore 1+1 Range',
    image: '/src/assets/images/apothecary_herbal_wellness_1797419627918.jpg',
    imageAlt: 'Saarvasri herbal wellness bottles and capsules arranged on stone',
    category: 'wellness',
    searchKeyword: '',
    sortOrder: 1,
  },
  {
    id: 'post-cold-pressed-oils',
    ribbon: 'Kitchen Essential',
    offerTag: 'Zero Fillers',
    title: 'Choosing Cold-Pressed Kitchen Oils',
    tagline:
      'Unrefined daily cooking oils, spices, and pantry staples packed fresh directly from our Tuni store.',
    date: 'Nov 03, 2026',
    ctaLabel: 'Shop Kitchen Care',
    image: '/src/assets/images/prod_cold_pressed_oils_1797413988757.jpg',
    imageAlt: 'Golden cold-pressed kitchen oil bottle with natural botanicals',
    category: 'kitchen-care',
    searchKeyword: '',
    sortOrder: 2,
  },
];

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function buildProductSlug(sku: string, name: string): string {
  return `${sku}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export interface ProductRowShape {
  id: string;
  slNo: number;
  sku: string;
  slug: string;
  name: string;
  categoryId: string;
  categoryLabel: string;
  subCategory: string;
  offer: string;
  packSize: string;
  price: number;
  discountPrice?: number;
  stockQuantity?: number;
  images?: string[];
  isActive?: boolean;
  createdAt?: string;
  bv: number;
  featured: boolean;
  inStock: boolean;
  image: string;
  imageAlt: string;
  shortDescription: string;
  details: string;
}

export function rowToProduct(row: ProductRowShape): Product {
  const catId = (
    row.categoryId in CATEGORY_LABELS_MAP ? row.categoryId : 'wellness'
  ) as Exclude<CategoryId, 'all'>;
  const offer = (
    row.offer === '1+1' || row.offer === '1+2' || row.offer === 'Single'
      ? row.offer
      : 'Single'
  ) as OfferType;
  const offerLabel = offer === 'Single' ? 'Single Pack' : `${offer} Offer`;

  const gallery =
    Array.isArray(row.images) && row.images.filter(Boolean).length > 0
      ? row.images.filter(Boolean)
      : row.image
      ? [row.image]
      : [];
  const primaryImage = gallery[0] || row.image;

  const hasDiscount =
    typeof row.discountPrice === 'number' &&
    row.discountPrice > 0 &&
    row.discountPrice < row.price;
  const effectivePrice = hasDiscount ? row.discountPrice! : row.price;
  const originalMrp = hasDiscount ? row.price : undefined;
  const effectiveInStock =
    row.inStock &&
    (typeof row.stockQuantity !== 'number' || row.stockQuantity > 0);

  return {
    id: row.id,
    slNo: row.slNo,
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    categoryId: catId,
    categoryLabel: CATEGORY_LABELS_MAP[catId],
    subCategory: row.subCategory,
    offer,
    bv: row.bv,
    featured: row.featured,
    origin: 'Saarvasri Herbs Pvt. Ltd.',
    badge: offer === 'Single' ? undefined : `${offer} Offer`,
    shortDescription: row.shortDescription,
    details: row.details,
    highlights: [
      `SKU Code: ${row.sku}`,
      `Pack Size: ${row.packSize} (${offerLabel})`,
      row.bv > 0 ? `Business Volume: ${row.bv} BV` : 'Official SHPL Store Supply',
    ],
    image: primaryImage,
    images: gallery,
    imageAlt: row.imageAlt,
    inStock: effectiveInStock,
    stockQuantity: row.stockQuantity,
    discountPrice: hasDiscount ? row.discountPrice : undefined,
    isActive: row.isActive !== false,
    createdAt: row.createdAt,
    variants: [
      {
        id: `${row.sku.toLowerCase()}-default`,
        label: row.packSize,
        price: effectivePrice,
        mrp: originalMrp,
      },
    ],
  };
}
