import test from 'node:test';
import assert from 'node:assert/strict';
import type { Product } from '../data/catalog';
import type { CartItem } from './storeLogic';
import {
  applyProductRealtimeEvent,
  getCartItemKey,
  reconcileCartWithCatalog,
} from './realtimeSync';

interface MockRow {
  id: string;
  sl_no: number;
  name: string;
  price: number;
  is_active?: boolean;
  in_stock?: boolean;
  stock_quantity?: number;
  image?: string;
}

function mapMockRow(row: MockRow): Product {
  return {
    id: row.id,
    slNo: row.sl_no,
    sku: `SKU-${row.id}`,
    slug: `slug-${row.id}`,
    name: row.name,
    categoryId: 'wellness',
    categoryLabel: 'Health & Wellness',
    subCategory: 'Capsules',
    offer: 'Single',
    bv: 10,
    featured: false,
    origin: 'Saarvasri Herbs Pvt. Ltd.',
    shortDescription: row.name,
    details: row.name,
    highlights: [],
    image: row.image || '/img.jpg',
    imageAlt: row.name,
    inStock: (row.in_stock ?? true) && (row.stock_quantity ?? 10) > 0,
    stockQuantity: row.stock_quantity,
    isActive: row.is_active !== false,
    variants: [{ id: `v-${row.id}`, label: '60 Caps', price: row.price }],
  };
}

const baseCatalog: Product[] = [
  mapMockRow({ id: 'p1', sl_no: 1, name: 'Tulsi Drops', price: 200 }),
  mapMockRow({ id: 'p2', sl_no: 2, name: 'Neem Soap', price: 60 }),
];

test('applyProductRealtimeEvent prepends active INSERTs on top and ignores inactive INSERTs', () => {
  const afterActiveInsert = applyProductRealtimeEvent(
    baseCatalog,
    'INSERT',
    { id: 'p3', sl_no: 325, name: 'New Herbal Tea', price: 150, is_active: true },
    null,
    mapMockRow
  );
  assert.equal(afterActiveInsert.length, 3);
  assert.equal(afterActiveInsert[0].id, 'p3');

  const afterInactiveInsert = applyProductRealtimeEvent(
    afterActiveInsert,
    'INSERT',
    { id: 'p4', sl_no: 326, name: 'Hidden Item', price: 100, is_active: false },
    null,
    mapMockRow
  );
  assert.equal(afterInactiveInsert.length, 3);
  assert.equal(afterInactiveInsert.some((p) => p.id === 'p4'), false);

  // Dedupe on duplicate INSERT
  const afterDupInsert = applyProductRealtimeEvent(
    afterActiveInsert,
    'INSERT',
    { id: 'p3', sl_no: 325, name: 'New Herbal Tea v2', price: 180, is_active: true },
    null,
    mapMockRow
  );
  assert.equal(afterDupInsert.length, 3);
  assert.equal(afterDupInsert[0].variants[0].price, 180);
});

test('applyProductRealtimeEvent updates price/stock in place, removes on hide/DELETE, and restores on un-hide', () => {
  const afterPriceEdit = applyProductRealtimeEvent(
    baseCatalog,
    'UPDATE',
    { id: 'p2', sl_no: 2, name: 'Neem Soap Plus', price: 75, is_active: true, stock_quantity: 0 },
    null,
    mapMockRow
  );
  assert.equal(afterPriceEdit.length, 2);
  assert.equal(afterPriceEdit[1].name, 'Neem Soap Plus');
  assert.equal(afterPriceEdit[1].variants[0].price, 75);
  assert.equal(afterPriceEdit[1].inStock, false);

  const afterHide = applyProductRealtimeEvent(
    afterPriceEdit,
    'UPDATE',
    { id: 'p1', sl_no: 1, name: 'Tulsi Drops', price: 200, is_active: false },
    null,
    mapMockRow
  );
  assert.equal(afterHide.length, 1);
  assert.equal(afterHide[0].id, 'p2');

  const afterUnhide = applyProductRealtimeEvent(
    afterHide,
    'UPDATE',
    { id: 'p1', sl_no: 1, name: 'Tulsi Drops', price: 220, is_active: true },
    null,
    mapMockRow
  );
  assert.equal(afterUnhide.length, 2);
  assert.equal(afterUnhide.find((p) => p.id === 'p1')?.variants[0].price, 220);

  const afterDelete = applyProductRealtimeEvent(
    afterUnhide,
    'DELETE',
    null,
    { id: 'p2', sl_no: 2, name: 'Neem Soap Plus', price: 75 },
    mapMockRow
  );
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, 'p1');
});

test('reconcileCartWithCatalog detects removed, out-of-stock, and price-changed items live', () => {
  const cart: CartItem[] = [
    {
      productId: 'p1',
      variantId: 'v-p1',
      name: 'Tulsi Drops',
      variantLabel: '60 Caps',
      unitPrice: 200,
      image: '/old.jpg',
      quantity: 2,
    },
    {
      productId: 'p2',
      variantId: 'v-p2',
      name: 'Neem Soap',
      variantLabel: '60 Caps',
      unitPrice: 60,
      image: '/soap.jpg',
      quantity: 1,
    },
    {
      productId: 'deleted-id',
      variantId: 'v-del',
      name: 'Old Balm',
      variantLabel: '1pc',
      unitPrice: 99,
      image: '/balm.jpg',
      quantity: 1,
    },
  ];

  // Before catalog finishes loading, do not flag items prematurely
  const beforeLoad = reconcileCartWithCatalog(cart, [], false);
  assert.equal(beforeLoad.hasBlockingIssues, false);
  assert.equal(beforeLoad.priceChangedCount, 0);

  const liveProducts: Product[] = [
    mapMockRow({ id: 'p1', sl_no: 1, name: 'Tulsi Drops Gold', price: 240, image: '/new.jpg' }),
    mapMockRow({ id: 'p2', sl_no: 2, name: 'Neem Soap', price: 60, stock_quantity: 0 }),
  ];

  const result = reconcileCartWithCatalog(cart, liveProducts, true);
  assert.equal(result.hasBlockingIssues, true);
  assert.equal(result.unavailableCount, 2); // p2 out of stock + deleted-id removed
  assert.equal(result.priceChangedCount, 1); // p1 200 -> 240

  assert.equal(result.items[0].name, 'Tulsi Drops Gold');
  assert.equal(result.items[0].unitPrice, 240);
  assert.equal(result.items[0].image, '/new.jpg');
  assert.equal(result.issuesByKey[getCartItemKey('p1', 'v-p1')]?.issue, 'price_changed');
  assert.equal(result.issuesByKey[getCartItemKey('p2', 'v-p2')]?.issue, 'out_of_stock');
  assert.equal(
    result.issuesByKey[getCartItemKey('deleted-id', 'v-del')]?.issue,
    'removed'
  );
});
