interface ShopTitleBannerProps {
  onResetAll: () => void;
  activeLabel?: string;
  bannerTitle?: string;
}

export function ShopTitleBanner({
  onResetAll,
  activeLabel,
  bannerTitle = 'Shop With Category',
}: ShopTitleBannerProps) {
  return (
    <section
      aria-label="Shop page header"
      className="relative overflow-hidden bg-[#FAFAFA] border-b border-[#EAEAEA]"
    >
      {/* Subtle geometric low-poly facet background matching reference banner */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
      >
        <g fill="none" stroke="#EBEBEB" strokeWidth="1">
          <polygon points="0,0 180,0 90,110" fill="#F4F4F4" />
          <polygon points="180,0 380,0 260,120" fill="#F9F9F9" />
          <polygon points="180,0 260,120 90,110" fill="#F1F1F1" />
          <polygon points="380,0 590,0 470,95" fill="#F5F5F5" />
          <polygon points="380,0 470,95 260,120" fill="#FAFAFA" />
          <polygon points="590,0 820,0 710,105" fill="#F3F3F3" />
          <polygon points="820,0 1040,0 920,115" fill="#F7F7F7" />
          <polygon points="1040,0 1260,0 1160,105" fill="#F3F3F3" />
          <polygon points="1260,0 1440,0 1350,125" fill="#F8F8F8" />
          <polygon points="0,0 90,110 0,220" fill="#F8F8F8" />
          <polygon points="90,110 260,120 175,220" fill="#F5F5F5" />
          <polygon points="260,120 470,95 390,220" fill="#F2F2F2" />
          <polygon points="470,95 710,105 585,220" fill="#F8F8F8" />
          <polygon points="710,105 920,115 830,220" fill="#F4F4F4" />
          <polygon points="920,115 1160,105 1045,220" fill="#F9F9F9" />
          <polygon points="1160,105 1350,125 1270,220" fill="#F3F3F3" />
          <polygon points="1350,125 1440,0 1440,220" fill="#F6F6F6" />
        </g>
      </svg>

      <div className="relative max-w-[1320px] mx-auto px-4 sm:px-8 py-11 sm:py-14 text-center">
        <h1 className="text-[28px] sm:text-[36px] font-bold text-[#222222] tracking-tight leading-tight">
          {bannerTitle}
        </h1>
        <nav
          aria-label="Breadcrumb"
          className="mt-2 flex items-center justify-center gap-2 text-xs text-[#777777]"
        >
          <button
            type="button"
            onClick={onResetAll}
            className="hover:text-[#17795E] transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">&gt;</span>
          <span className="text-[#222222] font-medium">
            {activeLabel || 'Shop Standard'}
          </span>
        </nav>
      </div>
    </section>
  );
}
