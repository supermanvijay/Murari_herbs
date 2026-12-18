import { useState } from 'react';
import { ArrowRight, Clock, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';
import type { CategoryId } from '../data/catalog';
import { DEFAULT_STORE_SETTINGS, type StoreSettings } from '../data/storeDefaults';

interface FooterProps {
  settings?: StoreSettings;
  onSelectCategory: (category: CategoryId) => void;
  onOpenOrders: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenAccount: () => void;
  onOpenWishlist: () => void;
}

export function Footer({
  settings = DEFAULT_STORE_SETTINGS,
  onSelectCategory,
  onOpenOrders,
  onOpenAbout,
  onOpenAdmin,
  onOpenAccount,
  onOpenWishlist,
}: FooterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribed(true);
    setEmail('');
  };

  const jumpToShop = () => {
    onSelectCategory('all');
    window.setTimeout(() => {
      const shopEl = document.getElementById('shop');
      if (shopEl) shopEl.scrollIntoView({ behavior: 'smooth' });
    }, 40);
  };

  const phoneList = settings.phones
    .split('|')
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <footer
      id="about-footer"
      className="bg-white border-t border-[#EAEAEA] text-[#222222]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-12 md:py-16 grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
        {/* Column 1: Brand & Store Contact Details */}
        <div className="md:col-span-5 space-y-5">
          <div>
            <div className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xs bg-[#17795E] text-white flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              </span>
              <div>
                <span className="font-bold text-lg text-[#222222] tracking-tight block leading-none">
                  {settings.storeName}
                </span>
                <span className="text-[11px] font-medium text-[#17795E] mt-1 block">
                  {settings.tagline}
                </span>
              </div>
            </div>
          </div>

          <ul className="space-y-2.5 text-xs text-[#777777] leading-relaxed">
            <li className="flex items-start gap-2.5">
              <MapPin
                className="w-3.5 h-3.5 text-[#17795E] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{settings.address}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail
                className="w-3.5 h-3.5 text-[#17795E] shrink-0"
                aria-hidden="true"
              />
              <a
                href={`mailto:${settings.email}`}
                className="hover:text-[#17795E] transition-colors"
              >
                {settings.email}
              </a>
            </li>
            <li className="flex items-center gap-2.5 tabular-nums">
              <Phone
                className="w-3.5 h-3.5 text-[#17795E] shrink-0"
                aria-hidden="true"
              />
              <span className="flex flex-wrap items-center gap-1.5">
                {phoneList.map((num, idx) => (
                  <span key={num} className="inline-flex items-center gap-1.5">
                    {idx > 0 && <span aria-hidden="true">|</span>}
                    <a
                      href={`tel:${num.replace(/\D/g, '')}`}
                      className="hover:text-[#17795E] transition-colors"
                    >
                      {num}
                    </a>
                  </span>
                ))}
              </span>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock
                className="w-3.5 h-3.5 text-[#17795E] shrink-0"
                aria-hidden="true"
              />
              <span>{settings.hours}</span>
            </li>
          </ul>
        </div>

        {/* Column 2: Useful Links */}
        <div className="md:col-span-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#222222] mb-4">
            Useful Links
          </h3>
          <ul className="space-y-2.5 text-xs text-[#777777]">
            <li>
              <a
                href="#top"
                className="hover:text-[#17795E] transition-colors whitespace-nowrap"
              >
                Home
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={jumpToShop}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Shop Products
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenAbout}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap"
              >
                About SHPL &amp; Store
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenOrders}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Check Delivery Details
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenWishlist}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Wishlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenAccount}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap"
              >
                Login / Account
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#17795E] transition-colors cursor-pointer whitespace-nowrap font-medium text-[#222222]"
              >
                Store Admin Panel
              </button>
            </li>
          </ul>
        </div>

        {/* Column 3: Newsletter */}
        <div className="md:col-span-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#222222]">
            Subscribe To Our Newsletter
          </h3>
          <p className="text-xs text-[#777777] leading-relaxed">
            Get SHPL restock alerts, 1+1 bundle updates, and direct Tuni store
            offers.
          </p>
          <form onSubmit={handleSubscribe} className="flex pt-1">
            <label htmlFor="newsletter-email" className="sr-only">
              Your Email Address
            </label>
            <input
              id="newsletter-email"
              type="email"
              required
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSubscribed(false);
              }}
              placeholder="Your Email Address"
              className="flex-1 min-w-0 h-11 px-3.5 text-xs bg-[#F6F6F6] border border-[#EAEAEA] text-[#222222] placeholder:text-[#777777] focus:outline-none focus:border-[#17795E]"
            />
            <button
              type="submit"
              aria-label="Subscribe to newsletter"
              className="h-11 px-4 bg-[#17795E] hover:bg-[#125E49] text-white transition-colors cursor-pointer shrink-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
            >
              <span>Join</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </form>
          {subscribed && (
            <p className="text-[11px] font-medium text-[#17795E]">
              Subscribed for SHPL price updates &amp; offers.
            </p>
          )}
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="bg-[#FAFAFA] border-t border-[#EAEAEA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#777777]">
          <span>
            © {new Date().getFullYear()} {settings.storeName} · {settings.tagline}.
          </span>
          <span className="text-[11px] text-[#777777]">
            Tuni, Andhra Pradesh · Genuine Herbal &amp; Wellness Care
          </span>
        </div>
      </div>
    </footer>
  );
}
