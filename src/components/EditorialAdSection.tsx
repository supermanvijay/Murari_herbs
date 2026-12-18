import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import type { CategoryId } from '../data/catalog';
import { DEFAULT_CAMPAIGNS, type CampaignPost } from '../data/storeDefaults';

interface EditorialAdSectionProps {
  campaigns?: CampaignPost[];
  onExploreCampaign: (category: CategoryId, searchKeyword?: string) => void;
}

export function EditorialAdSection({
  campaigns,
  onExploreCampaign,
}: EditorialAdSectionProps) {
  const posts = campaigns && campaigns.length > 0 ? campaigns : DEFAULT_CAMPAIGNS;
  const [slideIndex, setSlideIndex] = useState(0);
  const [enableTransition, setEnableTransition] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setSlideIndex(0);
  }, [posts.length]);

  // Seamless 3-second loop on mobile (< 768px) showing 1 full ad card at a time
  useEffect(() => {
    if (isPaused || posts.length <= 1) return;
    const mq = window.matchMedia('(max-width: 767px)');
    if (!mq.matches) {
      setEnableTransition(false);
      setSlideIndex(0);
    }
    const timer = window.setInterval(() => {
      if (!mq.matches) return;
      setEnableTransition(true);
      setSlideIndex((prev) => (prev >= posts.length ? 1 : prev + 1));
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isPaused, posts.length]);

  useEffect(() => {
    if (posts.length <= 1 || slideIndex < posts.length) return;
    const resetTimer = window.setTimeout(() => {
      setEnableTransition(false);
      setSlideIndex(0);
    }, 520);
    return () => window.clearTimeout(resetTimer);
  }, [slideIndex, posts.length]);

  const activeMobileDot = slideIndex % posts.length;

  const renderCard = (
    post: CampaignPost,
    keySuffix: string,
    isDuplicate = false
  ) => (
    <article
      key={`${post.id}-${keySuffix}`}
      aria-hidden={isDuplicate || undefined}
      data-testid={isDuplicate ? undefined : `ad-post-${post.id}`}
      className="group relative overflow-hidden border border-[#EAEAEA] bg-[#161E1B] text-white min-h-[340px] md:min-h-[370px] flex flex-col justify-between"
    >
      {/* Full-bleed campaign background visual */}
      <img
        src={post.image}
        alt={isDuplicate ? '' : post.imageAlt}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
      />

      {/* Layered editorial scrim for crisp contrast */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/55 to-black/30"
      />

      {/* Top Ad Ribbon + Offer Stamp */}
      <div className="relative z-10 p-5 sm:p-6 flex items-center justify-between gap-2">
        <span className="bg-[#17795E] text-white text-[10px] font-bold uppercase tracking-[0.12em] px-2.5 py-1 whitespace-nowrap">
          {post.ribbon}
        </span>
        <span className="bg-white/15 backdrop-blur-xs border border-white/25 text-white text-[10px] font-semibold uppercase tracking-[0.08em] px-2.5 py-1 shrink-0">
          {post.offerTag}
        </span>
      </div>

      {/* Bottom Ad Copy + Date + CTA */}
      <div className="relative z-10 p-5 sm:p-6 pt-12 flex flex-col items-start">
        <time
          dateTime={post.date}
          className="text-[11px] font-medium uppercase tracking-[0.1em] text-white/75 tabular-nums"
        >
          {post.date}
        </time>

        <h3 className="mt-1.5 text-xl sm:text-[22px] font-bold tracking-tight text-white leading-snug">
          {post.title}
        </h3>

        <p className="mt-2 text-xs text-white/85 leading-relaxed line-clamp-2">
          {post.tagline}
        </p>

        <button
          type="button"
          tabIndex={isDuplicate ? -1 : undefined}
          onClick={() =>
            onExploreCampaign(post.category, post.searchKeyword)
          }
          className="mt-4 inline-flex items-center gap-2 bg-white text-[#222222] group-hover:bg-[#17795E] group-hover:text-white text-[11px] font-bold uppercase tracking-[0.08em] px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{post.ctaLabel}</span>
          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        </button>
      </div>
    </article>
  );

  return (
    <section
      id="blog"
      aria-labelledby="recent-posts-ad-heading"
      className="bg-white border-t border-[#EAEAEA]"
    >
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-10 md:py-16">
        {/* Section Header */}
        <div className="mb-6 md:mb-7 pb-4 border-b border-[#EAEAEA] flex items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#17795E]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Store Campaigns &amp; Highlights</span>
            </div>
            <h2
              id="recent-posts-ad-heading"
              className="mt-1.5 text-xl sm:text-[30px] font-extrabold tracking-tight text-[#222222] leading-tight"
            >
              Recent Posts
            </h2>
          </div>

          <span className="md:hidden text-[11px] font-semibold text-[#777777] tabular-nums">
            {activeMobileDot + 1} / {posts.length}
          </span>
        </div>

        {/* Mobile (< 768px): 1 full-width ad card at a time, sliding sideways every 3s */}
        <div
          className="md:hidden"
          data-testid="mobile-ad-carousel"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={() => setIsPaused(true)}
          onTouchEnd={() => setIsPaused(false)}
        >
          <div className="overflow-hidden">
            <div
              style={{
                transform: `translate3d(-${slideIndex * 100}%, 0, 0)`,
                transition: enableTransition
                  ? 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)'
                  : 'none',
              }}
              className="flex will-change-transform"
            >
              {posts.map((post) => (
                <div key={post.id} className="w-full shrink-0">
                  {renderCard(post, 'm-primary')}
                </div>
              ))}
              {posts.length > 1 && (
                <div className="w-full shrink-0">
                  {renderCard(posts[0], 'm-dup', true)}
                </div>
              )}
            </div>
          </div>

          {posts.length > 1 && (
            <div
              className="mt-3 grid gap-2"
              style={{ gridTemplateColumns: `repeat(${posts.length}, minmax(0, 1fr))` }}
              role="tablist"
              aria-label="Recent campaign slides"
            >
              {posts.map((post, idx) => (
                <button
                  key={post.id}
                  type="button"
                  role="tab"
                  aria-selected={activeMobileDot === idx}
                  aria-label={`Show ${post.title}`}
                  onClick={() => {
                    setEnableTransition(true);
                    setSlideIndex(idx);
                  }}
                  className={`h-1 transition-colors cursor-pointer ${
                    activeMobileDot === idx ? 'bg-[#17795E]' : 'bg-[#E5E5E5]'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Desktop (>= 768px): Crisp 3-column advertisement poster grid */}
        <div className="hidden md:grid md:grid-cols-3 gap-6">
          {posts.map((post) => renderCard(post, 'desktop'))}
        </div>
      </div>
    </section>
  );
}
