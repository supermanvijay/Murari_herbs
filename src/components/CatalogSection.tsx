import { useEffect, useState } from 'react';
import {
  Grid2X2,
  LayoutGrid,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  CATEGORIES,
  type CategoryId,
  type Product,
} from '../data/catalog';
import {
  formatINR,
  getProductRatingSummary,
  type ProductReview,
  type SortOption,
} from '../utils/storeLogic';
import { CategoryCarousel } from './CategoryCarousel';
import { ProductCard } from './ProductCard';
import { ShopSidebar } from './ShopSidebar';

const PAGE_SIZE = 24;

interface CatalogSectionProps {
  selectedCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
  selectedSubCategory: string;
  onSelectSubCategory: (subCategory: string) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  priceBounds: { min: number; max: number };
  minPrice: number;
  maxPrice: number;
  onMinPriceChange: (value: number) => void;
  onMaxPriceChange: (value: number) => void;
  categoryCounts: Record<Exclude<CategoryId, 'all'>, number>;
  totalProductCount: number;
  filteredProducts: Product[];
  wishlistIds: string[];
  wishlistOnly: boolean;
  onToggleWishlistOnly: () => void;
  onToggleWishlist: (productId: string) => void;
  reviews: ProductReview[];
  onAddToCart: (product: Product, variantId: string) => void;
  onSelectProduct: (product: Product) => void;
  onResetAll: () => void;
  mobileFiltersOpen: boolean;
  onOpenMobileFilters: () => void;
  onCloseMobileFilters: () => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

export function CatalogSection({
  selectedCategory,
  onSelectCategory,
  selectedSubCategory,
  onSelectSubCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  priceBounds,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  categoryCounts,
  totalProductCount,
  filteredProducts,
  wishlistIds,
  wishlistOnly,
  onToggleWishlistOnly,
  onToggleWishlist,
  reviews,
  onAddToCart,
  onSelectProduct,
  onResetAll,
  mobileFiltersOpen,
  onOpenMobileFilters,
  onCloseMobileFilters,
  isLoading = false,
  error = null,
  onRetry,
}: CatalogSectionProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [desktopCols, setDesktopCols] = useState<4 | 3>(4);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    selectedCategory,
    selectedSubCategory,
    searchQuery,
    sortBy,
    minPrice,
    maxPrice,
    wishlistOnly,
  ]);

  useEffect(() => {
    if (!mobileFiltersOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobileFilters();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mobileFiltersOpen, onCloseMobileFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const visibleProducts = filteredProducts.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(nextPage);
    const shopEl = document.getElementById('shop');
    if (shopEl) {
      shopEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const activeCategoryName =
    selectedCategory === 'promotional-tools'
      ? 'Promotional Tools'
      : CATEGORIES.find((c) => c.id === selectedCategory)?.name ?? '';

  const isPriceFiltered =
    priceBounds.max > priceBounds.min &&
    maxPrice >= priceBounds.min &&
    (minPrice > priceBounds.min || maxPrice < priceBounds.max);

  const chips: { key: string; label: string; onClear: () => void }[] = [];
  if (selectedCategory !== 'all' && activeCategoryName) {
    chips.push({
      key: 'category',
      label: activeCategoryName,
      onClear: () => onSelectCategory('all'),
    });
  }
  if (selectedSubCategory !== 'all') {
    chips.push({
      key: 'tag',
      label: selectedSubCategory,
      onClear: () => onSelectSubCategory('all'),
    });
  }
  if (isPriceFiltered) {
    chips.push({
      key: 'price',
      label: `${formatINR(minPrice)} – ${formatINR(maxPrice)}`,
      onClear: () => {
        onMinPriceChange(priceBounds.min);
        onMaxPriceChange(priceBounds.max);
      },
    });
  }
  if (searchQuery.trim()) {
    chips.push({
      key: 'search',
      label: searchQuery.trim(),
      onClear: () => onSearchChange(''),
    });
  }
  if (wishlistOnly) {
    chips.push({
      key: 'wishlist',
      label: 'Saved Wishlist',
      onClear: onToggleWishlistOnly,
    });
  }

  // Page numbers window around safePage
  const pageNumbers: number[] = [];
  const startPage = Math.max(1, safePage - 1);
  const endPage = Math.min(totalPages, startPage + 2);
  const adjustedStart = Math.max(1, endPage - 2);
  for (let p = adjustedStart; p <= endPage; p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div id="shop" className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 md:py-14">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Section 3: Left Sidebar (Desktop) */}
        <aside
          aria-label="Product filters"
          className="hidden md:block md:col-span-3"
        >
          <ShopSidebar
            searchQuery={searchQuery}
            onSearchChange={onSearchChange}
            priceBounds={priceBounds}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onMinPriceChange={onMinPriceChange}
            onMaxPriceChange={onMaxPriceChange}
            selectedCategory={selectedCategory}
            onSelectCategory={onSelectCategory}
            categoryCounts={categoryCounts}
            totalProductCount={totalProductCount}
            selectedSubCategory={selectedSubCategory}
            onSelectSubCategory={onSelectSubCategory}
            onResetAll={onResetAll}
            idPrefix="desktop"
          />
        </aside>

        {/* Right Content Column: Category Row + Toolbar + Grid + Pagination */}
        <div className="md:col-span-9 min-w-0 space-y-6">
          {/* Section 4: Animated Scrolling Category Strip */}
          <CategoryCarousel
            selectedCategory={selectedCategory}
            categoryCounts={categoryCounts}
            onSelectCategory={onSelectCategory}
          />

          {/* Section 5: Toolbar (Single-line Filters + Result Count + Default Sorting) */}
          <div className="py-3 border-y border-[#EAEAEA] space-y-2.5">
            <div className="flex items-center justify-between gap-2 whitespace-nowrap">
              <div className="flex items-center gap-2 min-w-0">
                {/* Mobile Filters Trigger Button (< 768px) */}
                <button
                  type="button"
                  onClick={onOpenMobileFilters}
                  className="md:hidden inline-flex items-center gap-1 h-8 px-2.5 border border-[#E5E5E5] bg-white text-[11px] font-bold uppercase tracking-wide text-[#222222] shrink-0 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#17795E]" aria-hidden="true" />
                  <span>Filters</span>
                </button>

                <p className="text-[11px] sm:text-xs text-[#777777] tabular-nums truncate">
                  {isLoading && filteredProducts.length === 0 ? (
                    'Loading products...'
                  ) : filteredProducts.length > 0 ? (
                    <>
                      Showing {startIndex + 1}–
                      {Math.min(
                        startIndex + PAGE_SIZE,
                        filteredProducts.length
                      )}{' '}
                      Of {filteredProducts.length}
                      <span className="hidden sm:inline"> Results</span>
                    </>
                  ) : (
                    'Showing 0 Results'
                  )}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <label htmlFor="toolbar-sort" className="sr-only">
                  Sort products
                </label>
                <select
                  id="toolbar-sort"
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as SortOption)}
                  className="h-8 sm:h-9 px-2 sm:px-3 text-[11px] sm:text-xs font-medium bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E] cursor-pointer"
                >
                  <option value="featured">Default sorting</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                </select>

                <label htmlFor="toolbar-category" className="sr-only">
                  Quick category selector
                </label>
                <select
                  id="toolbar-category"
                  value={selectedCategory}
                  onChange={(e) => onSelectCategory(e.target.value as CategoryId)}
                  className="hidden sm:block h-9 px-3 text-xs font-medium bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E] cursor-pointer"
                >
                  <option value="all">Categories</option>
                  {CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                  <option value="promotional-tools">Promotional Tools</option>
                </select>

                <div className="hidden lg:flex items-center border border-[#E5E5E5]">
                  <button
                    type="button"
                    onClick={() => setDesktopCols(3)}
                    aria-label="3 column grid"
                    aria-pressed={desktopCols === 3}
                    className={`p-2 cursor-pointer ${
                      desktopCols === 3
                        ? 'text-[#17795E] bg-[#F6F6F6]'
                        : 'text-[#777777] hover:text-[#222222]'
                    }`}
                  >
                    <Grid2X2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDesktopCols(4)}
                    aria-label="4 column grid"
                    aria-pressed={desktopCols === 4}
                    className={`p-2 border-l border-[#E5E5E5] cursor-pointer ${
                      desktopCols === 4
                        ? 'text-[#17795E] bg-[#F6F6F6]'
                        : 'text-[#777777] hover:text-[#222222]'
                    }`}
                  >
                    <LayoutGrid className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {chips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {chips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={chip.onClear}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#E5E5E5] bg-white text-[11px] font-medium uppercase tracking-wide text-[#222222] hover:border-[#17795E] cursor-pointer"
                  >
                    <span>{chip.label}</span>
                    <X className="w-3 h-3 text-[#777777]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Section 6: Product Grid */}
          {isLoading && visibleProducts.length === 0 ? (
            <div
              aria-label="Loading products"
              className={`grid grid-cols-2 ${
                desktopCols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
              } gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-8`}
            >
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="space-y-2.5 animate-pulse">
                  <div className="aspect-square w-full bg-[#F1F1F1]" />
                  <div className="h-3.5 bg-[#F1F1F1] w-4/5 mx-auto" />
                  <div className="h-3 bg-[#F1F1F1] w-1/2 mx-auto" />
                  <div className="h-9 bg-[#F1F1F1] w-full mt-2" />
                </div>
              ))}
            </div>
          ) : visibleProducts.length > 0 ? (
            <>
              <div
                data-testid="product-grid"
                className={`grid grid-cols-2 ${
                  desktopCols === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-4'
                } gap-x-4 gap-y-7 sm:gap-x-6 sm:gap-y-8`}
              >
                {visibleProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={wishlistIds.includes(product.id)}
                    ratingSummary={getProductRatingSummary(product.id, reviews)}
                    onToggleWishlist={onToggleWishlist}
                    onAddToCart={onAddToCart}
                    onSelectProduct={onSelectProduct}
                  />
                ))}
              </div>

              {/* Section 7: Pagination */}
              <div className="pt-7 border-t border-[#EAEAEA] flex flex-col sm:flex-row items-center justify-between gap-4">
                <p className="text-xs text-[#777777] tabular-nums">
                  Showing {startIndex + 1}–
                  {Math.min(startIndex + PAGE_SIZE, filteredProducts.length)} Of{' '}
                  {filteredProducts.length} Results
                </p>

                {totalPages > 1 && (
                  <nav
                    aria-label="Product pagination"
                    className="flex items-center gap-1.5"
                  >
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => handlePageChange(safePage - 1)}
                      className="h-9 px-3 border border-[#E5E5E5] bg-white text-xs font-semibold uppercase text-[#222222] hover:border-[#17795E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      PREV
                    </button>
                    {pageNumbers.map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        aria-current={pageNum === safePage ? 'page' : undefined}
                        className={`w-9 h-9 border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          pageNum === safePage
                            ? 'bg-[#222222] border-[#222222] text-white'
                            : 'bg-white border-[#E5E5E5] text-[#222222] hover:border-[#17795E]'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => handlePageChange(safePage + 1)}
                      className="h-9 px-3.5 border border-[#E5E5E5] bg-white text-xs font-semibold uppercase text-[#222222] hover:border-[#17795E] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      NEXT
                    </button>
                  </nav>
                )}
              </div>
            </>
          ) : error && totalProductCount === 0 ? (
            <div
              data-testid="catalog-error-state"
              className="border border-[#EAEAEA] bg-[#F6F6F6] p-10 text-center"
            >
              <p className="text-lg font-bold text-[#222222]">
                Unable to load products
              </p>
              <p className="mt-1.5 text-xs text-[#777777] max-w-md mx-auto">
                {error}
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-5 px-6 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-semibold uppercase tracking-wide cursor-pointer"
                >
                  Retry Loading Products
                </button>
              )}
            </div>
          ) : (
            <div className="border border-[#EAEAEA] bg-[#F6F6F6] p-10 text-center">
              <p className="text-lg font-bold text-[#222222]">
                {totalProductCount === 0
                  ? 'No products added yet'
                  : 'No matching products found'}
              </p>
              <p className="mt-1.5 text-xs text-[#777777]">
                {totalProductCount === 0
                  ? 'Add products and prices anytime from the Store Admin Panel.'
                  : 'Try widening your price range, clearing search keywords, or resetting filters.'}
              </p>
              {totalProductCount > 0 && (
                <button
                  type="button"
                  onClick={onResetAll}
                  className="mt-5 px-6 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-semibold uppercase tracking-wide cursor-pointer"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Slide-In Filters Drawer (< 768px) */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden flex bg-black/45"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile product filters"
          onClick={(e) => {
            if (e.target === e.currentTarget) onCloseMobileFilters();
          }}
        >
          <div className="bg-white w-full max-w-xs h-full flex flex-col shadow-xl">
            <div className="px-5 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
              <span className="text-sm font-bold text-[#222222]">
                Filter Products
              </span>
              <button
                type="button"
                onClick={onCloseMobileFilters}
                aria-label="Close filters"
                className="p-1.5 text-[#222222] hover:text-[#17795E] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <ShopSidebar
                searchQuery={searchQuery}
                onSearchChange={onSearchChange}
                priceBounds={priceBounds}
                minPrice={minPrice}
                maxPrice={maxPrice}
                onMinPriceChange={onMinPriceChange}
                onMaxPriceChange={onMaxPriceChange}
                selectedCategory={selectedCategory}
                onSelectCategory={(cat) => {
                  onSelectCategory(cat);
                  onCloseMobileFilters();
                }}
                categoryCounts={categoryCounts}
                totalProductCount={totalProductCount}
                selectedSubCategory={selectedSubCategory}
                onSelectSubCategory={(sub) => {
                  onSelectSubCategory(sub);
                  onCloseMobileFilters();
                }}
                onResetAll={() => {
                  onResetAll();
                  onCloseMobileFilters();
                }}
                idPrefix="mobile"
              />
            </div>
            <div className="p-4 border-t border-[#EAEAEA]">
              <button
                type="button"
                onClick={onCloseMobileFilters}
                className="w-full py-3 bg-[#17795E] text-white text-xs font-bold uppercase tracking-wide cursor-pointer"
              >
                View {filteredProducts.length} Results
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
