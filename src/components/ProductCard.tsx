import { useState } from 'react';
import { Check, Heart, Leaf, ShoppingBag, Star } from 'lucide-react';
import type { Product } from '../data/catalog';
import { formatINR } from '../utils/storeLogic';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  ratingSummary: { average: number; count: number } | null;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product, variantId: string) => void;
  onSelectProduct: (product: Product) => void;
}

export function ProductCard({
  product,
  isWishlisted,
  ratingSummary,
  onToggleWishlist,
  onAddToCart,
  onSelectProduct,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const selectedVariant = product.variants[0];

  const handleAdd = () => {
    if (!product.inStock) return;
    onAddToCart(product, selectedVariant.id);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  // Top-left badge only reflects real offer or real variant MRP discount (no invented discounts)
  let topLeftBadge: string | null = null;
  if (selectedVariant.mrp && selectedVariant.mrp > selectedVariant.price) {
    const pct = Math.round(
      ((selectedVariant.mrp - selectedVariant.price) / selectedVariant.mrp) * 100
    );
    if (pct > 0) topLeftBadge = `-${pct}%`;
  } else if (product.offer !== 'Single') {
    topLeftBadge = `${product.offer} SALE`;
  }

  return (
    <article className="group bg-white flex flex-col">
      {/* Square #F6F6F6 image container, no shadow */}
      <div className="relative aspect-square w-full bg-[#F6F6F6] overflow-hidden">
        <button
          type="button"
          onClick={() => onSelectProduct(product)}
          aria-label={`View details for ${product.name}`}
          className="w-full h-full block cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#17795E]"
        >
          {!imgError ? (
            <img
              src={product.image}
              alt={product.imageAlt}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                !product.inStock ? 'opacity-60 grayscale' : ''
              }`}
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-[#17795E]">
              <Leaf className="w-8 h-8 mb-1.5" aria-hidden="true" />
              <span className="text-xs font-medium text-[#222222] text-center">
                {product.name}
              </span>
            </div>
          )}
        </button>

        {/* Top-left black SALE / offer badge */}
        {topLeftBadge && (
          <span className="pointer-events-none absolute top-2.5 left-2.5 bg-[#111111] text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wide">
            {topLeftBadge}
          </span>
        )}

        {/* Top-right green FEATURED badge */}
        {product.featured && (
          <span className="pointer-events-none absolute top-2.5 right-2.5 bg-[#17795E] text-white text-[10px] font-bold px-2 py-0.5 uppercase tracking-wide">
            FEATURED
          </span>
        )}

        {/* Out of Stock overlay */}
        {!product.inStock && (
          <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-[#111111]/85 text-white text-[10px] font-bold uppercase tracking-wider text-center py-1.5">
            Out of Stock
          </span>
        )}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted
              ? `Remove ${product.name} from wishlist`
              : `Add ${product.name} to wishlist`
          }
          aria-pressed={isWishlisted}
          className="absolute bottom-2.5 right-2.5 w-8 h-8 bg-white/95 border border-[#EAEAEA] flex items-center justify-center text-[#222222] hover:text-[#17795E] transition-colors cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 ${
              isWishlisted ? 'fill-[#17795E] text-[#17795E]' : ''
            }`}
            aria-hidden="true"
          />
        </button>
      </div>

      {/* Centered content below image */}
      <div className="pt-2.5 px-1 flex-1 flex flex-col items-center text-center">
        <h3 className="text-[13.5px] sm:text-[14px] font-semibold text-[#222222] leading-snug line-clamp-2">
          <button
            type="button"
            onClick={() => onSelectProduct(product)}
            className="hover:text-[#17795E] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17795E]"
          >
            {product.name}
          </button>
        </h3>

        <p className="mt-1 text-[11px] text-[#777777] leading-tight tabular-nums">
          {product.sku} · {selectedVariant.label}
          {product.bv > 0 ? ` · ${product.bv} BV` : ''}
        </p>

        {/* Stars shown strictly when real customer reviews exist */}
        {ratingSummary && (
          <div
            className="mt-1 flex items-center justify-center gap-1"
            aria-label={`Rated ${ratingSummary.average} out of 5 based on ${ratingSummary.count} reviews`}
          >
            <div className="flex items-center gap-0.5 text-[#F59E0B]">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-3.5 h-3.5 ${
                    star <= Math.round(ratingSummary.average)
                      ? 'fill-[#F59E0B] text-[#F59E0B]'
                      : 'text-[#DCDCDC]'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span className="text-[11px] text-[#777777] tabular-nums">
              ({ratingSummary.count})
            </span>
          </div>
        )}

        <div className="mt-1.5 flex items-baseline justify-center gap-2 tabular-nums">
          {selectedVariant.mrp && selectedVariant.mrp > selectedVariant.price && (
            <span className="text-xs text-[#999999] line-through">
              {formatINR(selectedVariant.mrp)}
            </span>
          )}
          <span className="text-[15px] font-bold text-[#17795E] leading-tight">
            {formatINR(selectedVariant.price)}
          </span>
        </div>

        {product.inStock &&
          typeof product.stockQuantity === 'number' &&
          product.stockQuantity > 0 &&
          product.stockQuantity <= 5 && (
            <p className="mt-1 text-[10px] font-semibold text-amber-700">
              Only {product.stockQuantity} left in stock
            </p>
          )}

        <button
          type="button"
          disabled={!product.inStock}
          onClick={handleAdd}
          aria-label={
            product.inStock
              ? `Add ${product.name} (${selectedVariant.label}) to cart`
              : `${product.name} is out of stock`
          }
          className="mt-auto pt-2.5 w-full cursor-pointer disabled:cursor-not-allowed"
        >
          <span
            className={`w-full min-h-[40px] py-2 px-3 inline-flex items-center justify-center gap-1.5 text-xs sm:text-[13px] font-semibold border transition-colors ${
              !product.inStock
                ? 'bg-[#F4F4F4] border-[#E5E5E5] text-[#888888]'
                : justAdded
                ? 'bg-[#222222] border-[#222222] text-white'
                : 'bg-[#17795E] hover:bg-[#125E49] border-[#17795E] text-white'
            }`}
          >
            {!product.inStock ? (
              <span>Out of Stock</span>
            ) : justAdded ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span>Added to Cart</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add to Cart</span>
              </>
            )}
          </span>
        </button>
      </div>
    </article>
  );
}
