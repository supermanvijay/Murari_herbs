import { Search, SlidersHorizontal, X } from 'lucide-react';
import { CATEGORIES, type CategoryId } from '../data/catalog';
import { formatINR } from '../utils/storeLogic';

export const SIDEBAR_TAGS = [
  'Capsules',
  'Wellness Juices',
  'Softgels',
  'Tablets',
  'Spangle Cleaners',
  'Kitchen Spices',
  'Skin Care',
  'Hair Care',
  'Agro Care',
  'Baby Care',
] as const;

interface ShopSidebarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  priceBounds: { min: number; max: number };
  minPrice: number;
  maxPrice: number;
  onMinPriceChange: (value: number) => void;
  onMaxPriceChange: (value: number) => void;
  selectedCategory: CategoryId;
  onSelectCategory: (category: CategoryId) => void;
  categoryCounts: Record<Exclude<CategoryId, 'all'>, number>;
  totalProductCount: number;
  selectedSubCategory: string;
  onSelectSubCategory: (subCategory: string) => void;
  onResetAll: () => void;
  idPrefix?: string;
}

export function ShopSidebar({
  searchQuery,
  onSearchChange,
  priceBounds,
  minPrice,
  maxPrice,
  onMinPriceChange,
  onMaxPriceChange,
  selectedCategory,
  onSelectCategory,
  categoryCounts,
  totalProductCount,
  selectedSubCategory,
  onSelectSubCategory,
  onResetAll,
  idPrefix = 'sidebar',
}: ShopSidebarProps) {
  const span = Math.max(1, priceBounds.max - priceBounds.min);
  const leftPercent = Math.round(((minPrice - priceBounds.min) / span) * 100);
  const rightPercent = Math.round(((maxPrice - priceBounds.min) / span) * 100);

  return (
    <div className="space-y-7">
      <div className="flex items-center gap-2 text-sm font-bold text-[#222222]">
        <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
        <span>Filters</span>
      </div>

      {/* Search Product */}
      <div>
        <label htmlFor={`${idPrefix}-search`} className="sr-only">
          Search Product
        </label>
        <div className="relative">
          <input
            id={`${idPrefix}-search`}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search Product"
            className="w-full h-10 pl-3.5 pr-9 text-xs sm:text-sm bg-white border border-[#E5E5E5] rounded-xs text-[#222222] placeholder:text-[#777777] focus:outline-none focus:border-[#17795E]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#777777] hover:text-[#222222] cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <Search
              className="w-4 h-4 text-[#17795E] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          )}
        </div>
      </div>

      {/* Price Range Slider */}
      <div className="pt-1 border-t border-[#EAEAEA]">
        <h3 className="mt-5 text-sm font-bold text-[#222222]">Price</h3>
        <div className="mt-4 relative h-5 flex items-center">
          <div className="w-full h-[3px] bg-[#E5E5E5] relative">
            <div
              className="absolute top-0 bottom-0 bg-[#17795E]"
              style={{
                left: `${leftPercent}%`,
                right: `${Math.max(0, 100 - rightPercent)}%`,
              }}
            />
          </div>
          <input
            type="range"
            aria-label="Minimum price"
            min={priceBounds.min}
            max={priceBounds.max}
            value={minPrice}
            onChange={(e) => {
              const next = Math.min(Number(e.target.value), maxPrice);
              onMinPriceChange(next);
            }}
            className="price-range-slider pointer-events-none appearance-none bg-transparent absolute inset-0 w-full h-full m-0"
          />
          <input
            type="range"
            aria-label="Maximum price"
            min={priceBounds.min}
            max={priceBounds.max}
            value={maxPrice}
            onChange={(e) => {
              const next = Math.max(Number(e.target.value), minPrice);
              onMaxPriceChange(next);
            }}
            className="price-range-slider pointer-events-none appearance-none bg-transparent absolute inset-0 w-full h-full m-0"
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-xs text-[#777777] tabular-nums">
          <span>Min Price: {formatINR(minPrice)}</span>
          <span>Max Price: {formatINR(maxPrice)}</span>
        </div>
      </div>

      {/* Categories with counts */}
      <div className="pt-1 border-t border-[#EAEAEA]">
        <h3 className="mt-5 text-sm font-bold text-[#222222] mb-3">Category</h3>
        <ul className="space-y-2 text-[13px]">
          <li>
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={`w-full flex items-center justify-between text-left transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'font-bold text-[#17795E]'
                  : 'text-[#222222] hover:text-[#17795E]'
              }`}
            >
              <span>All Products</span>
              <span className="text-[#777777] tabular-nums">
                ({totalProductCount})
              </span>
            </button>
          </li>
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category.id;
            return (
              <li key={category.id}>
                <button
                  type="button"
                  onClick={() =>
                    onSelectCategory(active ? 'all' : category.id)
                  }
                  className={`w-full flex items-center justify-between text-left transition-colors cursor-pointer ${
                    active
                      ? 'font-bold text-[#17795E]'
                      : 'text-[#222222] hover:text-[#17795E]'
                  }`}
                >
                  <span>{category.name}</span>
                  <span className="text-[#777777] tabular-nums">
                    ({categoryCounts[category.id]})
                  </span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() =>
                onSelectCategory(
                  selectedCategory === 'promotional-tools'
                    ? 'all'
                    : 'promotional-tools'
                )
              }
              className={`w-full flex items-center justify-between text-left transition-colors cursor-pointer ${
                selectedCategory === 'promotional-tools'
                  ? 'font-bold text-[#17795E]'
                  : 'text-[#222222] hover:text-[#17795E]'
              }`}
            >
              <span>Promotional Tools</span>
              <span className="text-[#777777] tabular-nums">
                ({categoryCounts['promotional-tools']})
              </span>
            </button>
          </li>
        </ul>
      </div>

      {/* Tags */}
      <div className="pt-1 border-t border-[#EAEAEA]">
        <h3 className="mt-5 text-sm font-bold text-[#222222] mb-3">Tags</h3>
        <div className="flex flex-wrap gap-2">
          {SIDEBAR_TAGS.map((tag) => {
            const active = selectedSubCategory === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onSelectSubCategory(active ? 'all' : tag)}
                aria-pressed={active}
                className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#222222] border-[#222222] text-white font-medium'
                    : 'bg-[#F6F6F6] border-[#EAEAEA] text-[#222222] hover:border-[#17795E]'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset button */}
      <div className="pt-2">
        <button
          type="button"
          onClick={onResetAll}
          className="px-6 py-2.5 bg-[#5B5252] hover:bg-[#222222] text-white text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
        >
          RESET
        </button>
      </div>
    </div>
  );
}
