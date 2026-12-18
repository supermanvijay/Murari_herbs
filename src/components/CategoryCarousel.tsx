import { CATEGORIES, type CategoryId } from '../data/catalog';

interface CategoryCarouselProps {
  selectedCategory: CategoryId;
  categoryCounts: Record<Exclude<CategoryId, 'all'>, number>;
  onSelectCategory: (category: CategoryId) => void;
}

export function CategoryCarousel({
  selectedCategory,
  categoryCounts,
  onSelectCategory,
}: CategoryCarouselProps) {
  const renderCategoryCard = (
    category: (typeof CATEGORIES)[number],
    isDuplicate: boolean
  ) => {
    const active = selectedCategory === category.id;
    const count = categoryCounts[category.id] ?? 0;

    return (
      <button
        key={`${isDuplicate ? 'dup-' : ''}${category.id}`}
        type="button"
        onClick={() => onSelectCategory(active ? 'all' : category.id)}
        aria-pressed={active}
        aria-hidden={isDuplicate ? true : undefined}
        tabIndex={isDuplicate ? -1 : undefined}
        className="group w-[138px] sm:w-[152px] shrink-0 mr-4 flex flex-col items-center text-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17795E]"
      >
        <div
          className={`relative w-full aspect-square bg-[#F6F6F6] overflow-hidden border transition-all duration-300 group-hover:-translate-y-1 ${
            active
              ? 'border-[#17795E] ring-1 ring-[#17795E]'
              : 'border-[#EAEAEA] group-hover:border-[#17795E]'
          }`}
        >
          <img
            src={category.image}
            alt={isDuplicate ? '' : category.imageAlt}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-108"
          />

          <span
            className={`absolute bottom-2 left-2 px-1.5 py-0.5 text-[10px] font-bold tabular-nums transition-colors duration-200 ${
              active
                ? 'bg-[#17795E] text-white'
                : 'bg-white/95 text-[#222222] border border-[#EAEAEA]'
            }`}
          >
            {count}
          </span>

          <span
            aria-hidden="true"
            className={`absolute inset-x-0 bottom-0 h-[2.5px] bg-[#17795E] origin-left transition-transform duration-300 ${
              active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
            }`}
          />
        </div>

        <span
          className={`mt-2 text-xs leading-snug transition-colors duration-200 ${
            active
              ? 'font-bold text-[#17795E]'
              : 'font-semibold text-[#222222] group-hover:text-[#17795E]'
          }`}
        >
          {category.name}
        </span>
      </button>
    );
  };

  return (
    <section id="categories" aria-labelledby="category-row-heading">
      <div className="flex items-baseline gap-3 mb-2.5">
        <h2
          id="category-row-heading"
          className="text-lg font-bold text-[#222222]"
        >
          Category
        </h2>
        {selectedCategory !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="text-xs font-semibold text-[#17795E] hover:underline cursor-pointer"
          >
            Show All
          </button>
        )}
      </div>

      <div
        className="category-marquee-viewport relative overflow-hidden pt-1.5 pb-1.5"
        data-testid="category-scroll-track"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-white to-transparent z-10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-transparent z-10"
        />

        <div className="category-marquee-track">
          {CATEGORIES.map((category) => renderCategoryCard(category, false))}
          {CATEGORIES.map((category) => renderCategoryCard(category, true))}
        </div>
      </div>
    </section>
  );
}
