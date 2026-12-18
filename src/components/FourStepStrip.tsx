import { PackageCheck, ShoppingBag, SlidersHorizontal, Truck } from 'lucide-react';

interface FourStepStripProps {
  totalProductCount?: number;
}

export function FourStepStrip({ totalProductCount = 0 }: FourStepStripProps) {
  const steps = [
    {
      num: '01',
      icon: SlidersHorizontal,
      title: 'Filter & Discover',
      description:
        totalProductCount > 0
          ? `Browse ${totalProductCount} SHPL wellness, personal, kitchen, and home care products by price or category.`
          : 'Browse our SHPL wellness, personal, kitchen, and home care catalog by price or category.',
    },
    {
      num: '02',
      icon: ShoppingBag,
      title: 'Add to Cart',
      description:
        'Add items in one tap with exact pack sizes, 1+1 offers, and Business Volume tracked.',
    },
    {
      num: '03',
      icon: Truck,
      title: 'Fast Shipping',
      description:
        'Dispatched promptly from our Tuni store with free delivery on orders above ₹999.',
    },
    {
      num: '04',
      icon: PackageCheck,
      title: 'Enjoy the Product',
      description:
        'Receive genuine Saarvasri Herbs formulations right at your doorstep.',
    },
  ] as const;

  return (
    <section
      aria-label="How ordering works"
      className="bg-[#F6F6F6] border-y border-[#EAEAEA]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-[#E5E5E5]">
          {steps.map(({ num, icon: Icon, title, description }) => (
            <div
              key={num}
              className="relative overflow-hidden py-7 px-2 md:px-6 flex items-start gap-4"
            >
              <div className="w-11 h-11 rounded-sm bg-white border border-[#E5E5E5] flex items-center justify-center shrink-0 text-[#222222]">
                <Icon className="w-5 h-5" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <div className="relative z-10 min-w-0 pr-4">
                <h2 className="text-[15px] font-bold text-[#222222] leading-snug">
                  {title}
                </h2>
                <p className="mt-1 text-xs text-[#777777] leading-relaxed">
                  {description}
                </p>
              </div>
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -bottom-3 right-3 text-[52px] font-bold leading-none text-[#222222]/[0.05] tabular-nums"
              >
                {num}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
