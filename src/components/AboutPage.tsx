import { useEffect } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Building2,
  Clock,
  Globe,
  Leaf,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import type { CategoryId } from '../data/catalog';
import { DEFAULT_STORE_SETTINGS, type StoreSettings } from '../data/storeDefaults';

interface AboutPageProps {
  totalProductCount: number;
  settings?: StoreSettings;
  onBackToShop: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenOrders: () => void;
}

const SHPL_VERTICALS: {
  id: CategoryId;
  title: string;
  summary: string;
}[] = [
  {
    id: 'wellness',
    title: 'Health & Wellness',
    summary:
      'Ayurvedic capsules, wellness juices, drops, tablets, and softgels for daily immunity, metabolism, and vitality.',
  },
  {
    id: 'personal-care',
    title: 'Personal Care',
    summary:
      'Herbal skin care, hair oils, shampoos, and gentle botanical hygiene essentials free from harsh chemicals.',
  },
  {
    id: 'kitchen-care',
    title: 'Kitchen Care',
    summary:
      'Cold-pressed culinary oils, pure forest honey, everyday spices, and natural food staples.',
  },
  {
    id: 'home-care',
    title: 'Home & Baby Care',
    summary:
      'Spangle surface cleaners alongside gentle massage oils and botanical care crafted for families and babies.',
  },
  {
    id: 'agro-care',
    title: 'Agro & Animal Care',
    summary:
      'Organic crop nutrition boosters and natural mineral supplements supporting healthier soil and livestock.',
  },
  {
    id: 'lifestyle',
    title: 'Lifestyle Essentials',
    summary:
      'Everyday wellness accessories and value 1+1 household packs curated for long-term family savings.',
  },
];

export function AboutPage({
  totalProductCount,
  settings = DEFAULT_STORE_SETTINGS,
  onBackToShop,
  onSelectCategory,
  onOpenOrders,
}: AboutPageProps) {
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const phoneList = settings.phones
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      data-testid="about-page"
      className="bg-white text-[#222222] min-h-[70vh]"
    >
      {/* Breadcrumb & Back Bar */}
      <div className="bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="About breadcrumb"
            className="flex flex-wrap items-center gap-2 text-xs text-[#777777]"
          >
            <button
              type="button"
              onClick={onBackToShop}
              className="hover:text-[#17795E] transition-colors cursor-pointer"
            >
              Home
            </button>
            <span aria-hidden="true">&gt;</span>
            <span className="text-[#222222] font-semibold">About Us</span>
          </nav>

          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Shop</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 md:py-12 space-y-10">
        {/* Intro Header */}
        <div className="pb-8 border-b border-[#EAEAEA]">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#17795E]">
              <Leaf className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{settings.tagline}</span>
            </div>
            <h1 className="mt-2 text-2xl sm:text-4xl font-extrabold tracking-tight text-[#222222]">
              About Saarvasri Herbs &amp; {settings.storeName}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#555555] leading-relaxed">
              {settings.aboutIntro}
            </p>
          </div>
        </div>

        {/* Two-Column Core Overview: SHPL Profile (Left) + Store Details (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: About SHPL */}
          <section
            aria-labelledby="shpl-heading"
            className="lg:col-span-7 space-y-8"
          >
            <div className="space-y-4">
              <h2
                id="shpl-heading"
                className="text-xl sm:text-2xl font-bold text-[#222222] tracking-tight"
              >
                About Saarvasri Herbs Pvt. Ltd. (SHPL)
              </h2>
              <p className="text-sm text-[#555555] leading-relaxed">
                {settings.shplStory1}
              </p>
              <p className="text-sm text-[#555555] leading-relaxed">
                {settings.shplStory2}
              </p>
            </div>

            {/* Key SHPL Highlights Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-[#FAFAFA] border border-[#EAEAEA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17795E]">
                  <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Founded</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-[#222222] tabular-nums">
                  {settings.shplFounded}
                </div>
                <p className="mt-1 text-xs text-[#777777]">
                  Kolkata roots · Pan-India SHPL wellness network
                </p>
              </div>

              <div className="bg-[#FAFAFA] border border-[#EAEAEA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17795E]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Product Catalog</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-[#222222] tabular-nums">
                  {totalProductCount}+ Products
                </div>
                <p className="mt-1 text-xs text-[#777777]">
                  Capsules, juices, oils, skin, home &amp; agro care
                </p>
              </div>

              <div className="bg-[#FAFAFA] border border-[#EAEAEA] p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17795E]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Standards</span>
                </div>
                <div className="mt-1.5 text-lg font-extrabold text-[#222222]">
                  {settings.shplStandards}
                </div>
                <p className="mt-1 text-xs text-[#777777]">
                  Certified quality management &amp; hygienic production
                </p>
              </div>
            </div>

            {/* Product Verticals */}
            <div className="space-y-4">
              <h3 className="text-base font-bold text-[#222222]">
                SHPL Product Ranges Available
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {SHPL_VERTICALS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectCategory(item.id)}
                    className="text-left p-4 bg-white border border-[#EAEAEA] hover:border-[#17795E] transition-colors cursor-pointer group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#222222] group-hover:text-[#17795E] transition-colors">
                        {item.title}
                      </span>
                      <ArrowRight
                        className="w-3.5 h-3.5 text-[#777777] group-hover:text-[#17795E] transition-colors shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[#777777] leading-relaxed">
                      {item.summary}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Right: Authorised Shop Details */}
          <aside
            aria-labelledby="store-details-heading"
            className="lg:col-span-5 bg-[#FAFAFA] border border-[#EAEAEA] p-6 sm:p-8 space-y-6"
          >
            <div className="pb-4 border-b border-[#EAEAEA]">
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#17795E]">
                Authorised Retail &amp; Dispatch Point
              </span>
              <h2
                id="store-details-heading"
                className="mt-1 text-xl font-bold text-[#222222]"
              >
                {settings.storeName} — Tuni Store
              </h2>
              <p className="mt-1.5 text-xs text-[#777777] leading-relaxed">
                Visit our outlet or order online for genuine SHPL stock, 1+1
                value packs, and prompt doorstep dispatch.
              </p>
            </div>

            <dl className="space-y-4 text-xs">
              <div className="flex items-start gap-3">
                <MapPin
                  className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#222222]">Store Address</dt>
                  <dd className="mt-0.5 text-[#555555] leading-relaxed">
                    {settings.address}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone
                  className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#222222]">Phone Support</dt>
                  <dd className="mt-0.5 text-[#555555] tabular-nums flex flex-wrap items-center gap-1.5">
                    {phoneList.map((num, idx) => (
                      <span key={num} className="inline-flex items-center gap-1.5">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <a
                          href={`tel:${num.replace(/\D/g, '')}`}
                          className="hover:text-[#17795E] transition-colors font-medium"
                        >
                          {num}
                        </a>
                      </span>
                    ))}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail
                  className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#222222]">Customer Care Email</dt>
                  <dd className="mt-0.5">
                    <a
                      href={`mailto:${settings.email}`}
                      className="text-[#555555] hover:text-[#17795E] transition-colors"
                    >
                      {settings.email}
                    </a>
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock
                  className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#222222]">Store Hours</dt>
                  <dd className="mt-0.5 text-[#555555]">{settings.hours}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Globe
                  className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="font-bold text-[#222222]">Official SHPL Portal</dt>
                  <dd className="mt-0.5 text-[#555555]">
                    {settings.officialPortal}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="pt-4 border-t border-[#EAEAEA] space-y-2.5 text-xs text-[#555555]">
              <div className="flex items-center justify-between">
                <span>Free Delivery Threshold</span>
                <span className="font-bold text-[#222222] tabular-nums">
                  Orders above ₹{settings.freeShippingThreshold.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>1+1 Offers &amp; BV</span>
                <span className="font-bold text-[#222222]">
                  Included on eligible packs
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Payment Options</span>
                <span className="font-bold text-[#222222]">
                  UPI · Cards · COD
                </span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={onBackToShop}
                className="flex-1 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider px-5 py-3 transition-colors cursor-pointer whitespace-nowrap"
              >
                Browse Products
              </button>
              <button
                type="button"
                onClick={onOpenOrders}
                className="flex-1 bg-white border border-[#E5E5E5] hover:border-[#17795E] text-[#222222] hover:text-[#17795E] text-xs font-bold uppercase tracking-wider px-5 py-3 transition-colors cursor-pointer whitespace-nowrap"
              >
                Check Delivery Details
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
