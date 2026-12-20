import type { Product } from '../data/catalog';
import type { CartItem } from './storeLogic';

export type RealtimeEventType = 'INSERT' | 'UPDATE' | 'DELETE';

export const SEEDED_SL_MAX = 324;

export function sortProductsNewestFirst(products: Product[]): Product[] {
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

export function applyProductRealtimeEvent<TRow extends { id?: string; is_active?: boolean | null }>(
  products: Product[],
  eventType: RealtimeEventType,
  newRow: TRow | null | undefined,
  oldRow: TRow | null | undefined,
  mapRow: (row: TRow) => Product
): Product[] {
  if (eventType === 'DELETE') {
    const targetId = oldRow?.id || newRow?.id;
    if (!targetId) return products;
    return products.filter((p) => p.id !== targetId);
  }

  if (!newRow || !newRow.id) {
    return products;
  }

  // If product is deactivated/hidden, remove it from public view immediately
  if (newRow.is_active === false) {
    return products.filter((p) => p.id !== newRow.id);
  }

  const mapped = mapRow(newRow);
  const existingIndex = products.findIndex((p) => p.id === mapped.id);

  if (eventType === 'INSERT') {
    if (existingIndex >= 0) {
      const next = [...products];
      next[existingIndex] = mapped;
      return sortProductsNewestFirst(next);
    }
    return [mapped, ...products];
  }

  // UPDATE
  if (existingIndex >= 0) {
    const next = [...products];
    next[existingIndex] = mapped;
    return next;
  }

  // Previously hidden/inactive product was reactivated -> insert newest on top
  return sortProductsNewestFirst([mapped, ...products]);
}

export type CartItemIssue = 'removed' | 'out_of_stock' | 'price_changed';

export interface ReconciledCartResult {
  items: CartItem[];
  issuesByKey: Record<string, { issue: CartItemIssue; message: string; previousPrice?: number }>;
  hasBlockingIssues: boolean;
  unavailableCount: number;
  priceChangedCount: number;
}

export function getCartItemKey(productId: string, variantId: string): string {
  return `${productId}::${variantId}`;
}

export function reconcileCartWithCatalog(
  cart: CartItem[],
  liveProducts: Product[],
  hasLoadedCatalog: boolean
): ReconciledCartResult {
  if (!hasLoadedCatalog || cart.length === 0) {
    return {
      items: cart,
      issuesByKey: {},
      hasBlockingIssues: false,
      unavailableCount: 0,
      priceChangedCount: 0,
    };
  }

  const byId = new Map<string, Product>();
  for (const product of liveProducts) {
    byId.set(product.id, product);
  }

  const issuesByKey: ReconciledCartResult['issuesByKey'] = {};
  let unavailableCount = 0;
  let priceChangedCount = 0;

  const items = cart.map((item) => {
    const key = getCartItemKey(item.productId, item.variantId);
    const live = byId.get(item.productId);

    if (!live || live.isActive === false) {
      unavailableCount += 1;
      issuesByKey[key] = {
        issue: 'removed',
        message: 'This product is no longer available. Remove it to continue.',
      };
      return item;
    }

    const matchedVariant =
      live.variants.find((v) => v.id === item.variantId) ?? live.variants[0];
    const nextPrice = matchedVariant?.price ?? item.unitPrice;
    const nextLabel = matchedVariant?.label ?? item.variantLabel;
    const nextBv = live.bv ?? item.bv;
    const nextImage = live.image || item.image;

    if (!live.inStock || (typeof live.stockQuantity === 'number' && live.stockQuantity <= 0)) {
      unavailableCount += 1;
      issuesByKey[key] = {
        issue: 'out_of_stock',
        message: 'Currently out of stock. Remove it to continue.',
      };
    } else if (nextPrice !== item.unitPrice) {
      priceChangedCount += 1;
      issuesByKey[key] = {
        issue: 'price_changed',
        previousPrice: item.unitPrice,
        message: `Price updated from ₹${item.unitPrice.toLocaleString('en-IN')} to ₹${nextPrice.toLocaleString('en-IN')}.`,
      };
    }

    if (
      live.name === item.name &&
      nextPrice === item.unitPrice &&
      nextLabel === item.variantLabel &&
      nextBv === item.bv &&
      nextImage === item.image &&
      live.sku === item.sku
    ) {
      return item;
    }

    return {
      ...item,
      sku: live.sku,
      name: live.name,
      variantLabel: nextLabel,
      unitPrice: nextPrice,
      bv: nextBv,
      image: nextImage,
    };
  });

  return {
    items,
    issuesByKey,
    hasBlockingIssues: unavailableCount > 0,
    unavailableCount,
    priceChangedCount,
  };
}
