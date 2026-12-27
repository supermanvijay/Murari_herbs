import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PackageX, RefreshCw } from 'lucide-react';
import {
  CATEGORIES,
  type CategoryId,
  type Product,
} from './data/catalog';
import {
  DEFAULT_CAMPAIGNS,
  DEFAULT_STORE_SETTINGS,
  type CampaignPost,
  type StoreSettings,
} from './data/storeDefaults';
import {
  addItemToCart,
  filterAndSortProducts,
  getCategoryCounts,
  getPriceBounds,
  removeCartItem,
  updateCartItemQuantity,
  type CartItem,
  type OrderRecord,
  type ProductReview,
  type SortOption,
} from './utils/storeLogic';
import {
  applyProductRealtimeEvent,
  getCartItemKey,
  reconcileCartWithCatalog,
} from './utils/realtimeSync';
import {
  broadcastStorefrontUpdate,
  fetchPublicStorefrontFromSupabase,
  forceReconnectRealtime,
  loadRuntimeSupabaseConfig,
  mapRawProductRow,
  subscribeToLocalSync,
  subscribeToRealtimeStatus,
  subscribeToRealtimeTable,
  type RawProductRow,
  type RealtimeConnectionState,
  type RealtimeTable,
} from './lib/supabaseClient';
import { Navbar } from './components/Navbar';
import { ShopTitleBanner } from './components/ShopTitleBanner';
import { CatalogSection } from './components/CatalogSection';
import { ProductDetailPage } from './components/ProductDetailPage';
import { OrderTrackingPage } from './components/OrderTrackingPage';
import { AboutPage } from './components/AboutPage';
import { AdminPage } from './components/AdminPage';
import { EditorialAdSection } from './components/EditorialAdSection';
import { FourStepStrip } from './components/FourStepStrip';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AccountModal, type CustomerProfile } from './components/AccountModal';

const CART_STORAGE_KEY = 'murari_essentials_cart_v1';
const ORDERS_STORAGE_KEY = 'murari_essentials_orders_v1';
const WISHLIST_STORAGE_KEY = 'murari_essentials_wishlist_v1';
const REVIEWS_STORAGE_KEY = 'murari_essentials_reviews_v1';
const CUSTOMER_STORAGE_KEY = 'murari_essentials_customer_v1';

type PageRoute =
  | { type: 'shop' }
  | { type: 'product'; productId: string; slug: string }
  | { type: 'orders' }
  | { type: 'about' }
  | { type: 'admin' };

function loadStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getRouteFromHash(catalog: Product[]): PageRoute {
  try {
    const hash = window.location.hash;
    if (hash === '#orders') return { type: 'orders' };
    if (hash === '#about') return { type: 'about' };
    if (hash === '#admin') return { type: 'admin' };
    if (hash.startsWith('#product/')) {
      const slug = decodeURIComponent(hash.slice('#product/'.length));
      const found = catalog.find((p) => p.slug === slug || p.id === slug);
      if (found) return { type: 'product', productId: found.id, slug: found.slug };
      if (slug) return { type: 'product', productId: '', slug };
    }
    return { type: 'shop' };
  } catch {
    return { type: 'shop' };
  }
}

export default function App() {
  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] =
    useState<CampaignPost[]>(DEFAULT_CAMPAIGNS);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );

  const priceBounds = useMemo(
    () => getPriceBounds(catalogProducts),
    [catalogProducts]
  );
  const categoryCounts = useMemo(
    () => getCategoryCounts(catalogProducts),
    [catalogProducts]
  );

  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const priceBoundsInitRef = useRef(false);
  const prevBoundsRef = useRef<{ min: number; max: number }>({ min: 0, max: 0 });
  const [wishlistOnly, setWishlistOnly] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() =>
    loadStoredJson<CartItem[]>(CART_STORAGE_KEY, [])
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    loadStoredJson<OrderRecord[]>(ORDERS_STORAGE_KEY, [])
  );
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    loadStoredJson<string[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [reviews, setReviews] = useState<ProductReview[]>(() =>
    loadStoredJson<ProductReview[]>(REVIEWS_STORAGE_KEY, [])
  );
  const [customer, setCustomer] = useState<CustomerProfile | null>(() =>
    loadStoredJson<CustomerProfile | null>(CUSTOMER_STORAGE_KEY, null)
  );

  const [route, setRoute] = useState<PageRoute>(() => getRouteFromHash([]));
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(true);
  const [hasLoadedStorefront, setHasLoadedStorefront] = useState(false);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const retryAttemptRef = useRef(0);
  const [realtimeState, setRealtimeState] =
    useState<RealtimeConnectionState>('connecting');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  // Keep slider bounds synchronized in a pure effect (never inside a state updater)
  useEffect(() => {
    if (catalogProducts.length === 0) {
      priceBoundsInitRef.current = false;
      prevBoundsRef.current = { min: 0, max: 0 };
      setMinPrice(0);
      setMaxPrice(0);
      return;
    }

    if (!priceBoundsInitRef.current) {
      priceBoundsInitRef.current = true;
      prevBoundsRef.current = priceBounds;
      setMinPrice(priceBounds.min);
      setMaxPrice(priceBounds.max);
      return;
    }

    const oldBounds = prevBoundsRef.current;
    prevBoundsRef.current = priceBounds;
    setMinPrice((prev) =>
      prev <= oldBounds.min || prev < priceBounds.min || prev > priceBounds.max
        ? priceBounds.min
        : prev
    );
    setMaxPrice((prev) =>
      prev >= oldBounds.max || prev > priceBounds.max || prev < priceBounds.min || prev === 0
        ? priceBounds.max
        : prev
    );
  }, [catalogProducts.length, priceBounds.min, priceBounds.max]);

  const applyStorefrontPayload = useCallback(
    (data: {
      products?: Product[];
      campaigns?: CampaignPost[];
      settings?: StoreSettings | null;
    }) => {
      if (Array.isArray(data.products)) {
        setCatalogProducts(data.products);
      }
      if (Array.isArray(data.campaigns) && data.campaigns.length > 0) {
        setCampaigns(data.campaigns);
      }
      if (data.settings) {
        setStoreSettings(data.settings);
      }
    },
    []
  );

  const refreshStorefront = useCallback(async () => {
    try {
      const res = await fetch('/api/storefront', {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' },
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        const data = await res.json();
        if (Array.isArray(data?.products)) {
          applyStorefrontPayload(data);
          retryAttemptRef.current = 0;
          setCatalogError(null);
          setIsLoadingCatalog(false);
          setHasLoadedStorefront(true);
          return;
        }
      }
    } catch {
      // Fall through to direct Supabase public read when API server is unavailable
    }

    if (await loadRuntimeSupabaseConfig()) {
      try {
        const sbData = await fetchPublicStorefrontFromSupabase();
        if (sbData && Array.isArray(sbData.products)) {
          applyStorefrontPayload(sbData);
          retryAttemptRef.current = 0;
          setCatalogError(null);
          setIsLoadingCatalog(false);
          setHasLoadedStorefront(true);
          return;
        }
      } catch {
        // Keep current live state while reconnecting
      }
    }

    setCatalogError(
      'Unable to load products right now. Please check your connection and try again.'
    );
    setIsLoadingCatalog(false);
  }, [applyStorefrontPayload]);

  const handleAdminStorefrontUpdated = useCallback(async () => {
    await refreshStorefront();
    broadcastStorefrontUpdate();
  }, [refreshStorefront]);

  // Initial fetch + shared per-table Supabase Realtime channels + mobile reconnect events
  useEffect(() => {
    void refreshStorefront();

    const unsubStatus = subscribeToRealtimeStatus((state) => {
      setRealtimeState(state);
    });

    const unsubLocal = subscribeToLocalSync(() => {
      void refreshStorefront();
    });

    let active = true;
    let unsubProducts = () => {};
    let unsubMeta: Array<() => void> = [];

    void loadRuntimeSupabaseConfig().then((ready) => {
      if (!active || !ready) return;

      unsubProducts = subscribeToRealtimeTable('products', (payload) => {
        setCatalogProducts((prev) =>
          applyProductRealtimeEvent(
            prev,
            payload.eventType,
            payload.new as RawProductRow | null,
            payload.old as RawProductRow | null,
            mapRawProductRow
          )
        );
        retryAttemptRef.current = 0;
        setCatalogError(null);
        setIsLoadingCatalog(false);
        setHasLoadedStorefront(true);
      });

      const metaTables: RealtimeTable[] = ['campaigns'];
      unsubMeta = metaTables.map((table) =>
        subscribeToRealtimeTable(table, () => {
          void refreshStorefront();
        })
      );
    });

    const handleResume = () => {
      forceReconnectRealtime();
      void refreshStorefront();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        handleResume();
      }
    };
    const handleOffline = () => {
      setRealtimeState('reconnecting');
    };

    window.addEventListener('focus', handleResume);
    window.addEventListener('online', handleResume);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      unsubStatus();
      unsubLocal();
      unsubProducts();
      for (const unsub of unsubMeta) {
        unsub();
      }
      window.removeEventListener('focus', handleResume);
      window.removeEventListener('online', handleResume);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refreshStorefront]);

  // Auto-retry with backoff if initial catalog fetch failed (even when realtime is connected)
  useEffect(() => {
    if (!catalogError || catalogProducts.length > 0) return;
    const delay = Math.min(15000, 3000 * 2 ** Math.min(retryAttemptRef.current, 2));
    retryAttemptRef.current += 1;
    const timer = window.setTimeout(() => {
      void refreshStorefront();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [catalogError, catalogProducts.length, refreshStorefront]);

  // Fallback polling every 30s ONLY while realtime is disconnected
  useEffect(() => {
    if (realtimeState === 'connected') return;
    const intervalId = window.setInterval(() => {
      forceReconnectRealtime();
      void refreshStorefront();
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [realtimeState, refreshStorefront]);

  useEffect(() => {
    const syncFromHash = () => {
      setRoute(getRouteFromHash(catalogProducts));
    };
    window.addEventListener('hashchange', syncFromHash);
    window.addEventListener('popstate', syncFromHash);
    return () => {
      window.removeEventListener('hashchange', syncFromHash);
      window.removeEventListener('popstate', syncFromHash);
    };
  }, [catalogProducts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors
    }
  }, [orders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        WISHLIST_STORAGE_KEY,
        JSON.stringify(wishlistIds)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors
    }
  }, [reviews]);

  useEffect(() => {
    try {
      if (customer) {
        window.localStorage.setItem(
          CUSTOMER_STORAGE_KEY,
          JSON.stringify(customer)
        );
      } else {
        window.localStorage.removeItem(CUSTOMER_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [customer]);

  const navigateToRoute = (nextRoute: PageRoute, targetHash: string) => {
    setRoute(nextRoute);
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, '', targetHash);
    }
  };

  const handleOpenProductPage = (product: Product) => {
    navigateToRoute(
      { type: 'product', productId: product.id, slug: product.slug },
      `#product/${encodeURIComponent(product.slug)}`
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenOrdersPage = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    navigateToRoute({ type: 'orders' }, '#orders');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAboutPage = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setIsAccountOpen(false);
    navigateToRoute({ type: 'about' }, '#about');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdminPage = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(false);
    setIsAccountOpen(false);
    navigateToRoute({ type: 'admin' }, '#admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToShop = (sectionId?: string) => {
    const targetHash = sectionId ? `#${sectionId}` : '#shop';
    navigateToRoute({ type: 'shop' }, targetHash);
    window.setTimeout(() => {
      if (sectionId) {
        const el = document.getElementById(sectionId);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 40);
  };

  const handleSelectCategory = (category: CategoryId) => {
    setSelectedCategory(category);
    setSelectedSubCategory('all');
  };

  const handleExploreAdCampaign = (
    category: CategoryId,
    searchKeyword?: string
  ) => {
    setSelectedCategory(category);
    setSelectedSubCategory('all');
    setSearchQuery(searchKeyword ?? '');
    setWishlistOnly(false);
    navigateToRoute({ type: 'shop' }, '#shop');
    window.setTimeout(() => {
      const shopEl = document.getElementById('shop');
      if (shopEl) shopEl.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const handleResetAll = () => {
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    setSearchQuery('');
    setSortBy('featured');
    setMinPrice(priceBounds.min);
    setMaxPrice(priceBounds.max);
    setWishlistOnly(false);
    if (route.type !== 'shop') {
      navigateToRoute({ type: 'shop' }, '#top');
    }
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlistIds((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleAddReview = (
    productId: string,
    rating: number,
    author: string,
    comment: string
  ) => {
    const nextReview: ProductReview = {
      id: `rev-${Date.now()}`,
      productId,
      rating,
      author,
      comment,
      createdAt: new Date().toISOString(),
    };
    setReviews((prev) => [nextReview, ...prev]);
  };

  const handleFocusSearch = () => {
    if (route.type !== 'shop') {
      navigateToRoute({ type: 'shop' }, '#shop');
    }
    window.setTimeout(() => {
      if (window.innerWidth < 768) {
        setMobileFiltersOpen(true);
        window.setTimeout(() => {
          document.getElementById('mobile-search')?.focus();
        }, 60);
      } else {
        const el = document.getElementById('desktop-search');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          el.focus();
        }
      }
    }, 40);
  };

  const filteredProducts = useMemo(() => {
    const hasBounds =
      priceBoundsInitRef.current &&
      priceBounds.max > priceBounds.min &&
      maxPrice >= priceBounds.min;
    const activeMinPrice =
      hasBounds && minPrice > priceBounds.min ? minPrice : undefined;
    const activeMaxPrice =
      hasBounds && maxPrice < priceBounds.max ? maxPrice : undefined;

    const base = filterAndSortProducts(
      catalogProducts,
      selectedCategory,
      searchQuery,
      sortBy,
      selectedSubCategory,
      activeMinPrice,
      activeMaxPrice
    );
    if (!wishlistOnly) return base;
    return base.filter((p) => wishlistIds.includes(p.id));
  }, [
    catalogProducts,
    selectedCategory,
    selectedSubCategory,
    searchQuery,
    sortBy,
    priceBounds.min,
    priceBounds.max,
    minPrice,
    maxPrice,
    wishlistOnly,
    wishlistIds,
  ]);

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const handleAddToCart = (product: Product, variantId: string, qty = 1) => {
    setCart((prev) => addItemToCart(prev, product, variantId, qty));
  };

  const handleUpdateQuantity = (
    productId: string,
    variantId: string,
    quantity: number
  ) => {
    setCart((prev) =>
      updateCartItemQuantity(prev, productId, variantId, quantity)
    );
  };

  const handleRemoveItem = (productId: string, variantId: string) => {
    setCart((prev) => removeCartItem(prev, productId, variantId));
  };

  // Reconcile cart items against the live catalog (updates price/name/image & flags removed/out-of-stock)
  const [priceNotices, setPriceNotices] = useState<
    Record<string, { issue: 'price_changed'; message: string; previousPrice?: number }>
  >({});

  const reconciledCart = useMemo(
    () => reconcileCartWithCatalog(cart, catalogProducts, hasLoadedStorefront),
    [cart, catalogProducts, hasLoadedStorefront]
  );

  useEffect(() => {
    if (!hasLoadedStorefront || cart.length === 0) return;

    const newPriceNotices: Record<
      string,
      { issue: 'price_changed'; message: string; previousPrice?: number }
    > = {};
    for (const [key, info] of Object.entries(reconciledCart.issuesByKey)) {
      if (info.issue === 'price_changed') {
        newPriceNotices[key] = {
          issue: 'price_changed',
          message: info.message,
          previousPrice: info.previousPrice,
        };
      }
    }
    if (Object.keys(newPriceNotices).length > 0) {
      setPriceNotices((prev) => ({ ...prev, ...newPriceNotices }));
    }

    const changed = reconciledCart.items.some(
      (item, idx) => item !== cart[idx]
    );
    if (changed) {
      setCart(reconciledCart.items);
    }
  }, [hasLoadedStorefront, cart, reconciledCart.items, reconciledCart.issuesByKey]);

  const effectiveCartIssues = useMemo(
    () => ({ ...priceNotices, ...reconciledCart.issuesByKey }),
    [priceNotices, reconciledCart.issuesByKey]
  );

  const handleRemoveUnavailableCartItems = () => {
    setCart((prev) =>
      prev.filter((item) => {
        const issue =
          reconciledCart.issuesByKey[
            getCartItemKey(item.productId, item.variantId)
          ]?.issue;
        return issue !== 'removed' && issue !== 'out_of_stock';
      })
    );
  };

  const handleOrderPlaced = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
  };

  const activeProduct = useMemo(() => {
    if (route.type !== 'product') return null;
    return (
      catalogProducts.find(
        (p) =>
          (route.productId && p.id === route.productId) ||
          (route.slug && p.slug === route.slug)
      ) ?? null
    );
  }, [route, catalogProducts]);

  const primaryPhone = useMemo(() => {
    const first = (storeSettings.phones || '').split('|')[0] || '';
    return first.replace(/\D/g, '');
  }, [storeSettings.phones]);

  // Dynamic SEO title & meta description per route
  useEffect(() => {
    const storeName = storeSettings.storeName || 'Murari Essentials';
    let title = `${storeName} — ${storeSettings.tagline || 'Authorised SHPL Store'}`;
    let description =
      storeSettings.aboutIntro ||
      'Genuine Ayurvedic, herbal wellness, and everyday essentials from Saarvasri Herbs Pvt. Ltd.';

    if (route.type === 'product' && activeProduct) {
      title = `${activeProduct.name} | ${storeName}`;
      description = activeProduct.shortDescription || activeProduct.details;
    } else if (route.type === 'about') {
      title = `About ${storeName} — Saarvasri Herbs Pvt. Ltd.`;
    } else if (route.type === 'orders') {
      title = `Track Order | ${storeName}`;
    } else if (route.type === 'admin') {
      title = `Admin Panel | ${storeName}`;
    }

    document.title = title;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', description);
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) ogTitle.setAttribute('content', title);
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) ogDesc.setAttribute('content', description);
  }, [route, activeProduct, storeSettings]);

  const activeCategoryLabel =
    selectedCategory === 'all'
      ? undefined
      : selectedCategory === 'promotional-tools'
      ? 'Promotional Tools'
      : CATEGORIES.find((c) => c.id === selectedCategory)?.name;

  return (
    <div id="top" className="min-h-screen flex flex-col bg-white text-[#222222]">
      <Navbar
        storeName={storeSettings.storeName}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        wishlistActive={wishlistOnly}
        customerName={customer?.name ?? null}
        activePage={route.type}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenOrders={handleOpenOrdersPage}
        onOpenAbout={handleOpenAboutPage}
        onOpenAdmin={handleOpenAdminPage}
        onOpenAccount={() => setIsAccountOpen(true)}
        onToggleWishlistView={() => {
          navigateToRoute({ type: 'shop' }, '#shop');
          setWishlistOnly((prev) => !prev);
          window.setTimeout(() => {
            const shopEl = document.getElementById('shop');
            if (shopEl) shopEl.scrollIntoView({ behavior: 'smooth' });
          }, 40);
        }}
        onFocusSearch={handleFocusSearch}
        onNavigateShop={handleBackToShop}
      />

      <main className="flex-1">
        {route.type === 'product' && activeProduct && (
          <ProductDetailPage
            product={activeProduct}
            allProducts={catalogProducts}
            isWishlisted={wishlistIds.includes(activeProduct.id)}
            wishlistIds={wishlistIds}
            reviews={reviews}
            defaultReviewerName={customer?.name ?? ''}
            whatsappNumber={primaryPhone}
            onBackToShop={() => handleBackToShop('shop')}
            onSelectCategory={handleSelectCategory}
            onSelectProduct={handleOpenProductPage}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onAddReview={handleAddReview}
          />
        )}

        {route.type === 'product' && !activeProduct && !hasLoadedStorefront && (
          <div className="max-w-4xl mx-auto px-4 py-16 animate-pulse">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="aspect-square bg-[#EAEAEA]" />
              <div className="space-y-4 py-4">
                <div className="h-5 w-1/3 bg-[#EAEAEA]" />
                <div className="h-8 w-3/4 bg-[#EAEAEA]" />
                <div className="h-6 w-1/4 bg-[#EAEAEA]" />
                <div className="h-20 w-full bg-[#EAEAEA]" />
              </div>
            </div>
          </div>
        )}

        {route.type === 'product' && !activeProduct && hasLoadedStorefront && (
          <section
            data-testid="product-unavailable"
            className="max-w-xl mx-auto px-4 py-20 text-center"
          >
            <div className="bg-white border border-[#EAEAEA] p-10 space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-[#F6F6F6] flex items-center justify-center">
                <PackageX className="w-6 h-6 text-[#777777]" aria-hidden="true" />
              </div>
              <h1 className="text-xl font-bold text-[#222222]">
                This product is no longer available
              </h1>
              <p className="text-sm text-[#777777] leading-relaxed">
                This item may have been removed or temporarily hidden from our
                catalog. Browse our live store to explore available essentials.
              </p>
              <button
                type="button"
                onClick={() => handleBackToShop('shop')}
                className="inline-flex items-center justify-center bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 cursor-pointer"
              >
                Back to Shop
              </button>
            </div>
          </section>
        )}

        {route.type === 'orders' && (
          <OrderTrackingPage
            orders={orders}
            onBackToShop={() => handleBackToShop('shop')}
          />
        )}

        {route.type === 'about' && (
          <AboutPage
            totalProductCount={catalogProducts.length}
            settings={storeSettings}
            onBackToShop={() => handleBackToShop('shop')}
            onSelectCategory={(cat) => {
              handleSelectCategory(cat);
              handleBackToShop('shop');
            }}
            onOpenOrders={handleOpenOrdersPage}
          />
        )}

        {route.type === 'admin' && (
          <AdminPage
            onBackToShop={() => handleBackToShop('shop')}
            onStorefrontUpdated={handleAdminStorefrontUpdated}
          />
        )}

        {route.type === 'shop' && (
          <>
            <ShopTitleBanner
              onResetAll={handleResetAll}
              activeLabel={activeCategoryLabel}
              bannerTitle={storeSettings.bannerTitle}
            />

            <CatalogSection
              selectedCategory={selectedCategory}
              onSelectCategory={handleSelectCategory}
              selectedSubCategory={selectedSubCategory}
              onSelectSubCategory={setSelectedSubCategory}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              sortBy={sortBy}
              onSortChange={setSortBy}
              priceBounds={priceBounds}
              minPrice={minPrice}
              maxPrice={maxPrice}
              onMinPriceChange={setMinPrice}
              onMaxPriceChange={setMaxPrice}
              categoryCounts={categoryCounts}
              totalProductCount={catalogProducts.length}
              filteredProducts={filteredProducts}
              wishlistIds={wishlistIds}
              wishlistOnly={wishlistOnly}
              onToggleWishlistOnly={() => setWishlistOnly((prev) => !prev)}
              onToggleWishlist={handleToggleWishlist}
              reviews={reviews}
              onAddToCart={(product, variantId) =>
                handleAddToCart(product, variantId, 1)
              }
              onSelectProduct={handleOpenProductPage}
              onResetAll={handleResetAll}
              mobileFiltersOpen={mobileFiltersOpen}
              onOpenMobileFilters={() => setMobileFiltersOpen(true)}
              onCloseMobileFilters={() => setMobileFiltersOpen(false)}
              isLoading={isLoadingCatalog}
              error={catalogError}
              onRetry={() => {
                setIsLoadingCatalog(true);
                setCatalogError(null);
                retryAttemptRef.current = 0;
                void refreshStorefront();
              }}
            />

            <EditorialAdSection
              campaigns={campaigns}
              onExploreCampaign={handleExploreAdCampaign}
            />
          </>
        )}

        {route.type !== 'admin' && (
          <FourStepStrip totalProductCount={catalogProducts.length} />
        )}
      </main>

      <Footer
        settings={storeSettings}
        onSelectCategory={(cat) => {
          navigateToRoute({ type: 'shop' }, '#shop');
          handleSelectCategory(cat);
        }}
        onOpenOrders={handleOpenOrdersPage}
        onOpenAbout={handleOpenAboutPage}
        onOpenAdmin={handleOpenAdminPage}
        onOpenAccount={() => setIsAccountOpen(true)}
        onOpenWishlist={() => {
          navigateToRoute({ type: 'shop' }, '#shop');
          setWishlistOnly(true);
          window.setTimeout(() => {
            const shopEl = document.getElementById('shop');
            if (shopEl) shopEl.scrollIntoView({ behavior: 'smooth' });
          }, 40);
        }}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={reconciledCart.items}
        cartIssues={effectiveCartIssues}
        hasBlockingIssues={reconciledCart.hasBlockingIssues}
        onRemoveUnavailable={handleRemoveUnavailableCartItems}
        settings={storeSettings}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          if (reconciledCart.hasBlockingIssues) return;
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={reconciledCart.items}
        cartIssues={effectiveCartIssues}
        hasBlockingIssues={reconciledCart.hasBlockingIssues}
        customer={customer}
        settings={storeSettings}
        onOrderPlaced={(order) => {
          setPriceNotices({});
          handleOrderPlaced(order);
        }}
        onOpenOrderTracker={handleOpenOrdersPage}
      />

      <AccountModal
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        customer={customer}
        onSaveCustomer={setCustomer}
        onSignOut={() => setCustomer(null)}
        wishlistCount={wishlistIds.length}
        orderCount={orders.length}
        onOpenWishlist={() => {
          navigateToRoute({ type: 'shop' }, '#shop');
          setWishlistOnly(true);
          window.setTimeout(() => {
            const shopEl = document.getElementById('shop');
            if (shopEl) shopEl.scrollIntoView({ behavior: 'smooth' });
          }, 40);
        }}
        onOpenOrders={handleOpenOrdersPage}
      />

      {hasLoadedStorefront && realtimeState === 'reconnecting' && (
        <div
          role="status"
          aria-live="polite"
          data-testid="reconnecting-indicator"
          className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 bg-[#222222] text-white text-xs font-medium px-3.5 py-2 shadow-lg border border-white/10"
        >
          <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-300" aria-hidden="true" />
          <span>Reconnecting...</span>
        </div>
      )}
    </div>
  );
}
