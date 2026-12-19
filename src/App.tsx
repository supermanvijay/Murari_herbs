import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CATEGORIES,
  PRODUCTS,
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
  fetchPublicStorefrontFromSupabase,
  isSupabasePublicConfigured,
  subscribeToStorefrontChanges,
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
  | { type: 'product'; product: Product }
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
      if (found) return { type: 'product', product: found };
    }
    return { type: 'shop' };
  } catch {
    return { type: 'shop' };
  }
}

export default function App() {
  const [catalogProducts, setCatalogProducts] = useState<Product[]>(PRODUCTS);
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
  const initialBounds = useMemo(() => getPriceBounds(PRODUCTS), []);
  const [minPrice, setMinPrice] = useState<number>(initialBounds.min);
  const [maxPrice, setMaxPrice] = useState<number>(initialBounds.max);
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

  const [route, setRoute] = useState<PageRoute>(() =>
    getRouteFromHash(PRODUCTS)
  );
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);

  const applyStorefrontPayload = useCallback(
    (data: {
      products?: Product[];
      campaigns?: CampaignPost[];
      settings?: StoreSettings | null;
    }) => {
      if (Array.isArray(data.products)) {
        setCatalogProducts(data.products);
        const nextBounds = getPriceBounds(data.products);
        setMinPrice((prev) =>
          prev < nextBounds.min || prev > nextBounds.max ? nextBounds.min : prev
        );
        setMaxPrice((prev) =>
          prev > nextBounds.max || prev < nextBounds.min || prev === 0
            ? nextBounds.max
            : prev
        );
      }
      if (Array.isArray(data.campaigns)) {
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
        applyStorefrontPayload(data);
        return;
      }
    } catch {
      // Fall through to direct Supabase public read when API server is unavailable
    }

    if (isSupabasePublicConfigured()) {
      try {
        const sbData = await fetchPublicStorefrontFromSupabase();
        if (sbData) {
          applyStorefrontPayload(sbData);
        }
      } catch {
        // Keep current/fallback catalog if Supabase is unreachable
      }
    }
  }, [applyStorefrontPayload]);

  useEffect(() => {
    refreshStorefront();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshStorefront();
      }
    };

    const unsubscribeRealtime = subscribeToStorefrontChanges(() => {
      refreshStorefront();
    });

    window.addEventListener('focus', refreshStorefront);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    const intervalId = window.setInterval(refreshStorefront, 15000);

    return () => {
      unsubscribeRealtime();
      window.removeEventListener('focus', refreshStorefront);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.clearInterval(intervalId);
    };
  }, [refreshStorefront]);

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
      { type: 'product', product },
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
    const base = filterAndSortProducts(
      catalogProducts,
      selectedCategory,
      searchQuery,
      sortBy,
      selectedSubCategory,
      minPrice,
      maxPrice
    );
    if (!wishlistOnly) return base;
    return base.filter((p) => wishlistIds.includes(p.id));
  }, [
    catalogProducts,
    selectedCategory,
    selectedSubCategory,
    searchQuery,
    sortBy,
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

  const handleOrderPlaced = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
    setCart([]);
  };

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
        {route.type === 'product' && (
          <ProductDetailPage
            product={route.product}
            allProducts={catalogProducts}
            isWishlisted={wishlistIds.includes(route.product.id)}
            wishlistIds={wishlistIds}
            reviews={reviews}
            defaultReviewerName={customer?.name ?? ''}
            onBackToShop={() => handleBackToShop('shop')}
            onSelectCategory={handleSelectCategory}
            onSelectProduct={handleOpenProductPage}
            onAddToCart={handleAddToCart}
            onToggleWishlist={handleToggleWishlist}
            onAddReview={handleAddReview}
          />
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
            onStorefrontUpdated={refreshStorefront}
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
        cart={cart}
        settings={storeSettings}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onCheckout={() => {
          setIsCartOpen(false);
          setIsCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cart={cart}
        customer={customer}
        settings={storeSettings}
        onOrderPlaced={handleOrderPlaced}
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
    </div>
  );
}
