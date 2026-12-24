import test from 'node:test';
import assert from 'node:assert/strict';
import { PRODUCTS } from '../data/catalog';
import {
  addItemToCart,
  calculateOrderTotals,
  createOrderRecord,
  filterAndSortProducts,
  getCategoryCounts,
  getPriceBounds,
  getProductRatingSummary,
  removeCartItem,
  updateCartItemQuantity,
  validateShippingAddress,
} from './storeLogic';

test('filterAndSortProducts filters by category, subcategory, SKU, price range, and sorts by price', () => {
  const all = filterAndSortProducts(PRODUCTS, 'all', '', 'featured');
  assert.equal(all.length, 324);

  const bounds = getPriceBounds(PRODUCTS);
  assert.ok(bounds.min > 0 && bounds.max >= bounds.min);

  const counts = getCategoryCounts(PRODUCTS);
  assert.equal(counts['kitchen-care'], 10);

  const kitchenCare = filterAndSortProducts(PRODUCTS, 'kitchen-care', '', 'featured');
  assert.equal(kitchenCare.length, 10);
  assert.ok(kitchenCare.every((p) => p.categoryId === 'kitchen-care'));

  const capsules = filterAndSortProducts(PRODUCTS, 'wellness', '', 'featured', 'Capsules');
  assert.equal(capsules.length, 22);

  const under100 = filterAndSortProducts(PRODUCTS, 'all', '', 'featured', 'all', 0, 100);
  assert.ok(under100.length > 0);
  assert.ok(under100.every((p) => p.variants[0].price <= 100));

  const skuSearch = filterAndSortProducts(PRODUCTS, 'all', 'SKURP-N265', 'featured');
  assert.equal(skuSearch.length, 1);
  assert.equal(skuSearch[0].name, 'Astha Care Capsule');

  const asc = filterAndSortProducts(PRODUCTS, 'all', '', 'price-asc');
  assert.ok(asc[0].variants[0].price <= asc[1].variants[0].price);

  const desc = filterAndSortProducts(PRODUCTS, 'all', '', 'price-desc');
  assert.ok(desc[0].variants[0].price >= desc[1].variants[0].price);

  assert.equal(getProductRatingSummary('shpl-skurp-n265', []), null);
  const summary = getProductRatingSummary('shpl-skurp-n265', [
    {
      id: 'r1',
      productId: 'shpl-skurp-n265',
      author: 'Ravi',
      rating: 5,
      comment: 'Genuine store product.',
      createdAt: '2026-12-16T00:00:00Z',
    },
    {
      id: 'r2',
      productId: 'shpl-skurp-n265',
      author: 'Meena',
      rating: 4,
      comment: 'Packed well.',
      createdAt: '2026-12-16T00:00:00Z',
    },
  ]);
  assert.deepEqual(summary, { average: 4.5, count: 2 });
});

test('cart add, increment, update, and remove operations maintain SKU integrity', () => {
  const astha = PRODUCTS.find((p) => p.sku === 'SKURP-N265')!;
  const honey = PRODUCTS.find((p) => p.sku === 'SKURP-1210')!;

  let cart = addItemToCart([], astha, astha.variants[0].id, 1);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 1);

  cart = addItemToCart(cart, astha, astha.variants[0].id, 2);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].quantity, 3);

  cart = addItemToCart(cart, honey, honey.variants[0].id, 1);
  assert.equal(cart.length, 2);

  cart = updateCartItemQuantity(cart, astha.id, astha.variants[0].id, 0);
  assert.equal(cart.length, 1);
  assert.equal(cart[0].productId, honey.id);

  cart = removeCartItem(cart, honey.id, honey.variants[0].id);
  assert.equal(cart.length, 0);
});

test('calculateOrderTotals applies shipping threshold, BV, and promo codes accurately', () => {
  const turmeric = PRODUCTS.find((p) => p.sku === 'SKURP-1176')!; // ₹48, 10 BV
  const bracelet = PRODUCTS.find((p) => p.sku === 'SKURP-0685')!; // ₹3999, 2500 BV

  const smallCart = addItemToCart([], turmeric, turmeric.variants[0].id, 2); // ₹96, 20 BV
  const smallTotals = calculateOrderTotals(smallCart, '', 'cod');
  assert.equal(smallTotals.subtotal, 96);
  assert.equal(smallTotals.totalBv, 20);
  assert.equal(smallTotals.shippingFee, 60);
  assert.equal(smallTotals.total, 156);
  assert.equal(smallTotals.amountForFreeShipping, 903);

  const largeCart = addItemToCart([], bracelet, bracelet.variants[0].id, 1); // ₹3999, 2500 BV
  const promoTotals = calculateOrderTotals(largeCart, 'organic10', 'upi');
  assert.equal(promoTotals.appliedPromoCode, 'ORGANIC10');
  assert.equal(promoTotals.discount, 250);
  assert.equal(promoTotals.totalBv, 2500);
  assert.equal(promoTotals.shippingFee, 0);
  assert.equal(promoTotals.total, 3749);
});

test('validateShippingAddress rejects invalid inputs and accepts valid details', () => {
  const invalid = validateShippingAddress({
    fullName: 'A',
    phone: '12345',
    email: 'bad-email',
    addressLine: '12',
    city: '',
    state: '',
    postalCode: '5600',
  });
  assert.ok(invalid.fullName);
  assert.ok(invalid.phone);
  assert.ok(invalid.email);
  assert.ok(invalid.addressLine);
  assert.ok(invalid.city);
  assert.ok(invalid.state);
  assert.ok(invalid.postalCode);

  const validAddress = {
    fullName: 'Ananya Sharma',
    phone: '9876543210',
    email: 'ananya@example.com',
    addressLine: 'Opposite SRI RAMA Movie Theatre',
    city: 'Tuni',
    state: 'Andhra Pradesh',
    postalCode: '533401',
  };
  assert.deepEqual(validateShippingAddress(validAddress), {});

  const honey = PRODUCTS.find((p) => p.sku === 'SKURP-1210')!; // ₹400, 120 BV
  const cart = addItemToCart([], honey, honey.variants[0].id, 2); // ₹800, 240 BV
  const order = createOrderRecord(cart, validAddress, 'cod', 'ORGANIC10', new Date('2026-12-16T10:00:00Z'));
  assert.match(order.orderId, /^ME-\d{4}$/);
  assert.equal(order.status, 'Order Confirmed');
  assert.equal(order.totals.subtotal, 800);
  assert.equal(order.totals.discount, 80);
  assert.equal(order.totals.shippingFee, 60);
  assert.equal(order.totals.total, 780);
  assert.equal(order.totals.totalBv, 240);
});

test('dynamic store settings and media/email validation helpers work as expected', async () => {
  const { isSafeMediaUrl, isValidEmail, rowToProduct } = await import('../data/storeDefaults');
  const turmeric = PRODUCTS.find((p) => p.sku === 'SKURP-1176')!;
  const cart = addItemToCart([], turmeric, turmeric.variants[0].id, 5); // ₹240

  const customTotals = calculateOrderTotals(cart, 'FEST20', 'upi', {
    freeShippingThreshold: 200,
    standardShippingFee: 90,
    promoCodes: {
      FEST20: { code: 'FEST20', percent: 20, maxDiscount: 100, label: '20% off' },
    },
  });
  assert.equal(customTotals.discount, 48);
  assert.equal(customTotals.shippingFee, 90);
  assert.equal(customTotals.total, 282);

  assert.equal(isSafeMediaUrl('/src/assets/images/prod_raw_forest_honey_1797413986914.jpg'), true);
  assert.equal(isSafeMediaUrl('https://example.com/bottle.jpg'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeMediaUrl('data:text/html,<script>'), false);

  assert.equal(isValidEmail('vijaypanduri647@gmail.com'), true);
  assert.equal(isValidEmail('invalid-email'), false);

  const mapped = rowToProduct({
    id: 'test-1',
    slNo: 1,
    sku: 'TEST-01',
    slug: 'test-01-tulsi',
    name: 'Tulsi Extract',
    categoryId: 'wellness',
    categoryLabel: 'Health & Wellness',
    subCategory: 'Drops',
    offer: '1+1',
    packSize: '30ml',
    price: 250,
    bv: 80,
    featured: true,
    inStock: true,
    image: '/src/assets/images/apothecary_herbal_wellness_1797419627918.jpg',
    imageAlt: 'Tulsi Extract',
    shortDescription: 'Pure Tulsi',
    details: 'Pure Tulsi drops',
  });
  assert.equal(mapped.badge, '1+1 Offer');
  assert.equal(mapped.variants[0].price, 250);
  assert.equal(mapped.variants[0].label, '30ml');
});

test('filterAndSortProducts and getCategoryCounts never drop products on undefined/NaN price bounds or unknown categories', () => {
  const sample = PRODUCTS.slice(0, 5);
  assert.equal(
    filterAndSortProducts(sample, 'all', '', 'featured', 'all', undefined, undefined).length,
    5
  );
  assert.equal(
    filterAndSortProducts(sample, 'all', '', 'featured', 'all', Number.NaN, Number.NaN).length,
    5
  );
  const withUnknownCat = [
    ...sample,
    {
      ...sample[0],
      id: 'unknown-cat-prod',
      categoryId: 'mystery' as unknown as (typeof sample)[0]['categoryId'],
    },
  ];
  const counts = getCategoryCounts(withUnknownCat);
  assert.ok(Object.values(counts).every((n) => Number.isFinite(n)));
});
