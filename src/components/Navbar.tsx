import { useState } from 'react';
import {
  Heart,
  Menu,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';

interface NavbarProps {
  storeName?: string;
  cartCount: number;
  wishlistCount: number;
  wishlistActive: boolean;
  customerName: string | null;
  activePage?: 'shop' | 'product' | 'orders' | 'about' | 'admin';
  onOpenCart: () => void;
  onOpenOrders: () => void;
  onOpenAbout: () => void;
  onOpenAdmin: () => void;
  onOpenAccount: () => void;
  onToggleWishlistView: () => void;
  onFocusSearch: () => void;
  onNavigateShop?: (sectionId?: string) => void;
}

export function Navbar({
  storeName = 'Murari Essentials',
  cartCount,
  wishlistCount,
  wishlistActive,
  customerName,
  activePage = 'shop',
  onOpenCart,
  onOpenOrders,
  onOpenAbout,
  onOpenAdmin,
  onOpenAccount,
  onToggleWishlistView,
  onFocusSearch,
  onNavigateShop,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[#EAEAEA]">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 h-[70px] flex items-center justify-between gap-4">
        {/* Left: Brand Logo */}
        <a
          href="#top"
          onClick={() => onNavigateShop?.()}
          className="inline-flex items-center gap-2 text-[#222222] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17795E]"
        >
          <span className="w-8 h-8 rounded-xs bg-[#17795E] text-white flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="font-bold text-lg sm:text-[20px] tracking-tight text-[#222222]">
            {storeName}
          </span>
        </a>

        {/* Center: Primary Navigation */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-[13px] font-semibold uppercase tracking-[0.04em] text-[#222222]"
        >
          <a
            href="#top"
            onClick={() => onNavigateShop?.()}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'shop' ? 'text-[#17795E]' : 'hover:text-[#17795E]'
            }`}
          >
            Home
          </a>
          <a
            href="#shop"
            onClick={() => onNavigateShop?.('shop')}
            className="hover:text-[#17795E] transition-colors whitespace-nowrap shrink-0"
          >
            Shop
          </a>
          <a
            href="#blog"
            onClick={() => onNavigateShop?.('blog')}
            className="hover:text-[#17795E] transition-colors whitespace-nowrap shrink-0"
          >
            Blog
          </a>
          <a
            href="#about"
            onClick={(e) => {
              e.preventDefault();
              onOpenAbout();
            }}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'about' ? 'text-[#17795E]' : 'hover:text-[#17795E]'
            }`}
          >
            About
          </a>
          <a
            href="#admin"
            onClick={(e) => {
              e.preventDefault();
              onOpenAdmin();
            }}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activePage === 'admin' ? 'text-[#17795E]' : 'hover:text-[#17795E]'
            }`}
          >
            Admin
          </a>
        </nav>

        {/* Right: Login, Search, Wishlist, Cart + Mobile Hamburger */}
        <div className="flex items-center gap-3 sm:gap-5 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            className="hidden md:inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#222222] hover:text-[#17795E] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{customerName ? customerName : 'Login / Register'}</span>
          </button>

          <button
            type="button"
            onClick={onFocusSearch}
            aria-label="Search products"
            className="hidden sm:inline-flex p-1.5 text-[#222222] hover:text-[#17795E] transition-colors cursor-pointer"
          >
            <Search className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onToggleWishlistView}
            aria-label={`Wishlist (${wishlistCount} saved)`}
            aria-pressed={wishlistActive}
            className={`relative p-1.5 transition-colors cursor-pointer ${
              wishlistActive
                ? 'text-[#17795E]'
                : 'text-[#222222] hover:text-[#17795E]'
            }`}
          >
            <Heart
              className={`w-[18px] h-[18px] ${
                wishlistActive ? 'fill-[#17795E]' : ''
              }`}
              aria-hidden="true"
            />
            {wishlistCount > 0 && (
              <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#222222] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label={`Open shopping cart with ${cartCount} items`}
            className="relative inline-flex items-center gap-1.5 p-1.5 text-[#222222] hover:text-[#17795E] transition-colors cursor-pointer"
          >
            <ShoppingCart className="w-[19px] h-[19px]" aria-hidden="true" />
            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#17795E] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden p-1.5 text-[#222222] hover:text-[#17795E] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" aria-hidden="true" />
            ) : (
              <Menu className="w-6 h-6" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer (< 768px) */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-[#EAEAEA] bg-white px-4 py-4 space-y-2">
          <nav aria-label="Mobile Navigation" className="flex flex-col space-y-1">
            <a
              href="#top"
              onClick={() => {
                closeMobileMenu();
                onNavigateShop?.('top');
              }}
              className={`px-3 py-2.5 text-sm font-semibold hover:bg-[#F6F6F6] ${
                activePage === 'shop' ? 'text-[#17795E]' : 'text-[#222222]'
              }`}
            >
              Home
            </a>
            <a
              href="#shop"
              onClick={() => {
                closeMobileMenu();
                onNavigateShop?.('shop');
              }}
              className="px-3 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#F6F6F6]"
            >
              Shop
            </a>
            <a
              href="#blog"
              onClick={() => {
                closeMobileMenu();
                onNavigateShop?.('blog');
              }}
              className="px-3 py-2.5 text-sm font-semibold text-[#222222] hover:bg-[#F6F6F6]"
            >
              Blog
            </a>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                closeMobileMenu();
                onOpenAbout();
              }}
              className={`px-3 py-2.5 text-sm font-semibold hover:bg-[#F6F6F6] ${
                activePage === 'about' ? 'text-[#17795E]' : 'text-[#222222]'
              }`}
            >
              About
            </a>
            <a
              href="#admin"
              onClick={(e) => {
                e.preventDefault();
                closeMobileMenu();
                onOpenAdmin();
              }}
              className={`px-3 py-2.5 text-sm font-semibold hover:bg-[#F6F6F6] ${
                activePage === 'admin' ? 'text-[#17795E]' : 'text-[#222222]'
              }`}
            >
              Admin Panel
            </a>
          </nav>

          <div className="pt-2 border-t border-[#EAEAEA] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                onOpenAccount();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 text-[11px] font-semibold border border-[#E5E5E5] text-[#222222] whitespace-nowrap cursor-pointer"
            >
              <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{customerName || 'Login / Register'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeMobileMenu();
                onOpenOrders();
              }}
              className="px-2.5 py-2.5 text-[11px] font-semibold bg-[#F6F6F6] border border-[#E5E5E5] text-[#222222] whitespace-nowrap cursor-pointer"
            >
              Check Delivery Details
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
