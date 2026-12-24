import {
  COD_HANDLING_FEE,
  FREE_SHIPPING_THRESHOLD,
  PROMO_CODES,
  STANDARD_SHIPPING_FEE,
  type CategoryId,
  type Product,
} from '../data/catalog';
import type { OrderStatus, PromoCodeRule } from '../data/storeDefaults';

export type SortOption = 'featured' | 'price-asc' | 'price-desc';
export type PaymentMethod = 'cod' | 'upi' | 'card';

export interface CartItem {
  productId: string;
  variantId: string;
  sku?: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  bv?: number;
  image: string;
  quantity: number;
}

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  addressLine: string;
  city: string;
  state: string;
  postalCode: string;
  notes?: string;
}

export interface OrderTotals {
  itemCount: number;
  totalBv: number;
  subtotal: number;
  discount: number;
  shippingFee: number;
  codFee: number;
  total: number;
  amountForFreeShipping: number;
  appliedPromoCode: string | null;
}

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  status:
    | OrderStatus
    | 'Confirmed — Preparing Harvest'
    | 'Packed for Dispatch'
    | 'Out for Delivery';
  paymentMethod: PaymentMethod;
  address: ShippingAddress;
  items: CartItem[];
  totals: OrderTotals;
}

export type AddressValidationErrors = Partial<Record<keyof ShippingAddress, string>>;

export interface ProductReview {
  id: string;
  productId: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function getPriceBounds(products: Product[]): { min: number; max: number } {
  if (products.length === 0) return { min: 0, max: 0 };
  let min = Infinity;
  let max = -Infinity;
  for (const product of products) {
    for (const v of product.variants) {
      if (v.price < min) min = v.price;
      if (v.price > max) max = v.price;
    }
  }
  return {
    min: Number.isFinite(min) ? min : 0,
    max: Number.isFinite(max) ? max : 0,
  };
}

export function getCategoryCounts(
  products: Product[]
): Record<Exclude<CategoryId, 'all'>, number> {
  const counts: Record<Exclude<CategoryId, 'all'>, number> = {
    wellness: 0,
    'personal-care': 0,
    'home-care': 0,
    'agro-care': 0,
    'animal-care': 0,
    'kitchen-care': 0,
    'baby-care': 0,
    lifestyle: 0,
    'promotional-tools': 0,
  };
  for (const product of products) {
    if (product.categoryId in counts) {
      counts[product.categoryId] += 1;
    }
  }
  return counts;
}

export function getProductRatingSummary(
  productId: string,
  reviews: ProductReview[]
): { average: number; count: number } | null {
  const matching = reviews.filter((r) => r.productId === productId);
  if (matching.length === 0) return null;
  const total = matching.reduce((sum, r) => sum + r.rating, 0);
  return {
    average: Number((total / matching.length).toFixed(1)),
    count: matching.length,
  };
}

export function filterAndSortProducts(
  products: Product[],
  category: CategoryId,
  searchQuery: string,
  sort: SortOption,
  subCategory = 'all',
  minPrice?: number,
  maxPrice?: number
): Product[] {
  const query = searchQuery.trim().toLowerCase();
  const hasMin = typeof minPrice === 'number' && Number.isFinite(minPrice);
  const hasMax = typeof maxPrice === 'number' && Number.isFinite(maxPrice);

  const filtered = products.filter((product) => {
    const matchesCategory = category === 'all' || product.categoryId === category;
    if (!matchesCategory) return false;
    const matchesSubCategory =
      subCategory === 'all' || product.subCategory === subCategory;
    if (!matchesSubCategory) return false;

    const basePrice = product.variants[0]?.price ?? 0;
    if (hasMin && basePrice < minPrice) return false;
    if (hasMax && basePrice > maxPrice) return false;

    if (!query) return true;
    return (
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query) ||
      product.subCategory.toLowerCase().includes(query) ||
      product.categoryLabel.toLowerCase().includes(query) ||
      product.shortDescription.toLowerCase().includes(query) ||
      product.origin.toLowerCase().includes(query)
    );
  });

  const sorted = [...filtered];
  if (sort === 'price-asc') {
    sorted.sort((a, b) => (a.variants[0]?.price ?? 0) - (b.variants[0]?.price ?? 0));
  } else if (sort === 'price-desc') {
    sorted.sort((a, b) => (b.variants[0]?.price ?? 0) - (a.variants[0]?.price ?? 0));
  }
  return sorted;
}

export function addItemToCart(
  cart: CartItem[],
  product: Product,
  variantId: string,
  quantityToAdd = 1
): CartItem[] {
  if (quantityToAdd <= 0) return cart;
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const existingIndex = cart.findIndex(
    (item) => item.productId === product.id && item.variantId === variant.id
  );

  if (existingIndex >= 0) {
    return cart.map((item, idx) =>
      idx === existingIndex
        ? { ...item, quantity: Math.min(99, item.quantity + quantityToAdd) }
        : item
    );
  }

  return [
    ...cart,
    {
      productId: product.id,
      variantId: variant.id,
      sku: product.sku,
      name: product.name,
      variantLabel: variant.label,
      unitPrice: variant.price,
      bv: product.bv,
      image: product.image,
      quantity: Math.min(99, quantityToAdd),
    },
  ];
}

export function updateCartItemQuantity(
  cart: CartItem[],
  productId: string,
  variantId: string,
  nextQuantity: number
): CartItem[] {
  if (nextQuantity <= 0) {
    return cart.filter(
      (item) => !(item.productId === productId && item.variantId === variantId)
    );
  }
  return cart.map((item) =>
    item.productId === productId && item.variantId === variantId
      ? { ...item, quantity: Math.min(99, nextQuantity) }
      : item
  );
}

export function removeCartItem(
  cart: CartItem[],
  productId: string,
  variantId: string
): CartItem[] {
  return cart.filter(
    (item) => !(item.productId === productId && item.variantId === variantId)
  );
}

export interface StorePricingConfig {
  freeShippingThreshold?: number;
  standardShippingFee?: number;
  promoCodes?: Record<string, PromoCodeRule>;
}

export function calculateOrderTotals(
  cart: CartItem[],
  promoCodeInput = '',
  paymentMethod: PaymentMethod = 'cod',
  config?: StorePricingConfig
): OrderTotals {
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalBv = cart.reduce((sum, item) => sum + (item.bv ?? 0) * item.quantity, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const freeThreshold =
    typeof config?.freeShippingThreshold === 'number'
      ? config.freeShippingThreshold
      : FREE_SHIPPING_THRESHOLD;
  const stdShippingFee =
    typeof config?.standardShippingFee === 'number'
      ? config.standardShippingFee
      : STANDARD_SHIPPING_FEE;
  const activePromos = config?.promoCodes ?? PROMO_CODES;

  const normalizedPromo = promoCodeInput.trim().toUpperCase();
  const promo = normalizedPromo ? activePromos[normalizedPromo] : undefined;

  let discount = 0;
  let appliedPromoCode: string | null = null;
  if (promo && subtotal > 0) {
    discount = Math.min(promo.maxDiscount, Math.round((subtotal * promo.percent) / 100));
    appliedPromoCode = promo.code;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingFee =
    subtotal === 0 || discountedSubtotal >= freeThreshold ? 0 : stdShippingFee;
  const codFee = subtotal > 0 && paymentMethod === 'cod' ? COD_HANDLING_FEE : 0;
  const amountForFreeShipping = Math.max(0, freeThreshold - discountedSubtotal);

  return {
    itemCount,
    totalBv,
    subtotal,
    discount,
    shippingFee,
    codFee,
    total: discountedSubtotal + shippingFee + codFee,
    amountForFreeShipping,
    appliedPromoCode,
  };
}

export function validateShippingAddress(address: ShippingAddress): AddressValidationErrors {
  const errors: AddressValidationErrors = {};

  if (!address.fullName.trim() || address.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const digitsOnlyPhone = address.phone.replace(/\D/g, '');
  if (digitsOnlyPhone.length !== 10) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(address.email.trim())) {
    errors.email = 'Enter a valid email address for order updates.';
  }

  if (!address.addressLine.trim() || address.addressLine.trim().length < 8) {
    errors.addressLine = 'Enter house number, street, and locality.';
  }

  if (!address.city.trim() || address.city.trim().length < 2) {
    errors.city = 'Enter your city or town.';
  }

  if (!address.state.trim() || address.state.trim().length < 2) {
    errors.state = 'Select or enter your state.';
  }

  const pinPattern = /^\d{6}$/;
  if (!pinPattern.test(address.postalCode.trim())) {
    errors.postalCode = 'Enter a valid 6-digit PIN code.';
  }

  return errors;
}

export function generateOrderId(now = new Date()): string {
  const num = 1000 + ((now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds()) % 8999);
  return `ME-${num}`;
}

export function createOrderRecord(
  cart: CartItem[],
  address: ShippingAddress,
  paymentMethod: PaymentMethod,
  promoCodeInput = '',
  now = new Date(),
  config?: StorePricingConfig
): OrderRecord {
  return {
    orderId: generateOrderId(now),
    createdAt: now.toISOString(),
    status: 'Order Confirmed',
    paymentMethod,
    address: {
      ...address,
      fullName: address.fullName.trim(),
      phone: address.phone.replace(/\D/g, ''),
      email: address.email.trim(),
      addressLine: address.addressLine.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      postalCode: address.postalCode.trim(),
      notes: address.notes?.trim() || '',
    },
    items: cart.map((item) => ({ ...item })),
    totals: calculateOrderTotals(cart, promoCodeInput, paymentMethod, config),
  };
}
