import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Star,
} from 'lucide-react';
import type { CategoryId, Product } from '../data/catalog';
import {
  formatINR,
  getProductRatingSummary,
  type ProductReview,
} from '../utils/storeLogic';
import { ProductCard } from './ProductCard';

interface ProductDetailPageProps {
  product: Product;
  allProducts?: Product[];
  isWishlisted: boolean;
  wishlistIds: string[];
  reviews: ProductReview[];
  defaultReviewerName?: string;
  whatsappNumber?: string;
  onBackToShop: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectProduct: (product: Product) => void;
  onAddToCart: (product: Product, variantId: string, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
  onAddReview: (
    productId: string,
    rating: number,
    author: string,
    comment: string
  ) => void;
}

export function ProductDetailPage({
  product,
  allProducts = [],
  isWishlisted,
  wishlistIds,
  reviews,
  defaultReviewerName = '',
  whatsappNumber = '',
  onBackToShop,
  onSelectCategory,
  onSelectProduct,
  onAddToCart,
  onToggleWishlist,
  onAddReview,
}: ProductDetailPageProps) {
  const galleryImages =
    Array.isArray(product.images) && product.images.length > 0
      ? product.images
      : [product.image];
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState(
    product.variants[0].id
  );
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState(defaultReviewerName);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedImageIndex(0);
    setSelectedVariantId(product.variants[0].id);
    setQuantity(1);
    setJustAdded(false);
    setReviewRating(5);
    setReviewAuthor(defaultReviewerName);
    setReviewComment('');
    setReviewError(null);
  }, [product.id, defaultReviewerName]);

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) ??
    product.variants[0];

  const productReviews = reviews.filter((r) => r.productId === product.id);
  const ratingSummary = getProductRatingSummary(product.id, reviews);

  const relatedProducts = allProducts
    .filter((p) => p.categoryId === product.categoryId && p.id !== product.id)
    .slice(0, 4);

  const handleConfirmAdd = () => {
    if (!product.inStock) return;
    onAddToCart(product, variant.id, quantity);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1400);
  };

  const activeImage = galleryImages[selectedImageIndex] || product.image;
  const discountPct =
    variant.mrp && variant.mrp > variant.price
      ? Math.round(((variant.mrp - variant.price) / variant.mrp) * 100)
      : 0;
  const cleanWaDigits = whatsappNumber.replace(/\D/g, '');
  const waHref = cleanWaDigits
    ? `https://wa.me/${cleanWaDigits.length === 10 ? `91${cleanWaDigits}` : cleanWaDigits}?text=${encodeURIComponent(
        `Hi Murari Essentials, I want to order:\n${quantity} × ${product.name} (${variant.label}, SKU: ${product.sku}) — ${formatINR(variant.price * quantity)}`
      )}`
    : '';

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const author = reviewAuthor.trim();
    const comment = reviewComment.trim();
    if (author.length < 2) {
      setReviewError('Please enter your name (at least 2 characters).');
      return;
    }
    if (comment.length < 5) {
      setReviewError('Please share a short comment (at least 5 characters).');
      return;
    }
    onAddReview(product.id, reviewRating, author, comment);
    setReviewComment('');
    setReviewError(null);
  };

  return (
    <div
      data-testid="product-detail-page"
      className="bg-white text-[#222222]"
    >
      {/* Breadcrumb & Back Bar */}
      <div className="bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Product breadcrumb"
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
            <button
              type="button"
              onClick={() => {
                onSelectCategory(product.categoryId);
                onBackToShop();
              }}
              className="hover:text-[#17795E] transition-colors cursor-pointer"
            >
              {product.categoryLabel}
            </button>
            <span aria-hidden="true">&gt;</span>
            <span className="text-[#222222] font-medium truncate max-w-[220px] sm:max-w-none">
              {product.name}
            </span>
          </nav>

          <button
            type="button"
            onClick={onBackToShop}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] hover:text-[#17795E] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Shop</span>
          </button>
        </div>
      </div>

      {/* Main Product Showcase */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left: Square #F6F6F6 image container + multi-image thumbnails */}
          <div className="md:col-span-5 lg:col-span-5 space-y-3">
            <div className="relative aspect-square w-full bg-[#F6F6F6] border border-[#EAEAEA] overflow-hidden">
              <img
                src={activeImage}
                alt={product.imageAlt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`w-full h-full object-cover ${
                  !product.inStock ? 'opacity-65 grayscale' : ''
                }`}
              />
              {discountPct > 0 ? (
                <span className="absolute top-3 left-3 bg-[#111111] text-white text-[11px] font-bold px-2.5 py-1 uppercase tracking-wide">
                  -{discountPct}% OFF
                </span>
              ) : (
                product.offer !== 'Single' && (
                  <span className="absolute top-3 left-3 bg-[#111111] text-white text-[11px] font-bold px-2.5 py-1 uppercase tracking-wide">
                    {product.offer} SALE
                  </span>
                )
              )}
              {product.featured && (
                <span className="absolute top-3 right-3 bg-[#17795E] text-white text-[11px] font-bold px-2.5 py-1 uppercase tracking-wide">
                  FEATURED
                </span>
              )}
              {!product.inStock && (
                <span className="absolute inset-x-0 bottom-0 bg-[#111111]/85 text-white text-xs font-bold uppercase tracking-wider text-center py-2">
                  Out of Stock
                </span>
              )}
            </div>

            {galleryImages.length > 1 && (
              <div className="grid grid-cols-5 gap-2">
                {galleryImages.map((imgUrl, idx) => (
                  <button
                    key={`${imgUrl}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIndex(idx)}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    className={`aspect-square bg-[#F6F6F6] border overflow-hidden cursor-pointer ${
                      idx === selectedImageIndex
                        ? 'border-[#17795E] ring-1 ring-[#17795E]'
                        : 'border-[#EAEAEA] hover:border-[#999999]'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Full Product Info & Purchase Actions */}
          <div className="md:col-span-7 lg:col-span-7 flex flex-col">
            <div className="text-xs text-[#777777] font-medium">
              <span>{product.categoryLabel}</span>
              <span aria-hidden="true"> · </span>
              <span>{product.subCategory}</span>
              <span aria-hidden="true"> · </span>
              <span className="font-mono">{product.sku}</span>
            </div>

            <h1 className="mt-2 font-bold text-2xl sm:text-4xl text-[#222222] leading-tight">
              {product.name}
            </h1>

            {ratingSummary && (
              <div className="mt-2.5 flex items-center gap-1.5">
                <div className="flex items-center gap-0.5 text-[#F59E0B]">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(ratingSummary.average)
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-[#DCDCDC]'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="text-xs text-[#777777] tabular-nums">
                  {ratingSummary.average} ({ratingSummary.count}{' '}
                  {ratingSummary.count === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-baseline gap-3 pb-4 border-b border-[#EAEAEA]">
              <span className="font-bold text-3xl text-[#17795E] tabular-nums">
                {formatINR(variant.price)}
              </span>
              {variant.mrp && variant.mrp > variant.price && (
                <span className="text-base text-[#999999] line-through tabular-nums">
                  {formatINR(variant.mrp)}
                </span>
              )}
              <span className="text-xs font-semibold text-[#222222] px-2 py-0.5 bg-[#F6F6F6] border border-[#EAEAEA]">
                {product.offer === 'Single'
                  ? 'Single Pack'
                  : `${product.offer} Offer`}
              </span>
              {product.bv > 0 && (
                <span className="text-xs font-semibold text-[#777777] tabular-nums">
                  {product.bv} BV
                </span>
              )}
              <span
                className={`text-xs font-bold px-2 py-0.5 uppercase tracking-wide ${
                  !product.inStock
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : typeof product.stockQuantity === 'number' &&
                      product.stockQuantity > 0 &&
                      product.stockQuantity <= 5
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-[#F0F9F6] text-[#17795E] border border-[#CFE8DF]'
                }`}
              >
                {!product.inStock
                  ? 'Out of Stock'
                  : typeof product.stockQuantity === 'number' &&
                    product.stockQuantity > 0 &&
                    product.stockQuantity <= 5
                  ? `Only ${product.stockQuantity} Left`
                  : 'In Stock'}
              </span>
            </div>

            <p className="mt-4 text-sm text-[#777777] leading-relaxed">
              {product.details}
            </p>

            <ul className="mt-4 space-y-2 text-xs text-[#222222]">
              {product.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check
                    className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <div className="text-xs font-bold text-[#222222] mb-2">
                Pack Size
              </div>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const active = v.id === variant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#222222] border-[#222222] text-white'
                          : 'bg-white border-[#E5E5E5] text-[#222222] hover:border-[#17795E]'
                      }`}
                    >
                      {v.label} · {formatINR(v.price)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-5 border-t border-[#EAEAEA] flex flex-wrap items-center gap-3">
              <div
                className="inline-flex items-center border border-[#E5E5E5] bg-white"
                role="group"
                aria-label="Quantity"
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="p-3 text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
                >
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="px-4 text-sm font-bold tabular-nums text-[#222222]">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Increase quantity"
                  className="p-3 text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.inStock}
                onClick={handleConfirmAdd}
                className={`flex-1 min-w-[200px] min-h-[46px] inline-flex items-center justify-center gap-2 font-bold text-xs uppercase tracking-wide py-3 px-6 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap tabular-nums ${
                  !product.inStock
                    ? 'bg-[#EAEAEA] text-[#777777]'
                    : justAdded
                    ? 'bg-[#222222] text-white'
                    : 'bg-[#17795E] hover:bg-[#125E49] text-white'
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
                    <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                    <span>Add to Cart — {formatINR(variant.price * quantity)}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label={
                  isWishlisted
                    ? `Remove ${product.name} from wishlist`
                    : `Save ${product.name} to wishlist`
                }
                aria-pressed={isWishlisted}
                className="h-[46px] w-[46px] border border-[#E5E5E5] bg-white hover:border-[#17795E] flex items-center justify-center cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 ${
                    isWishlisted ? 'fill-[#17795E] text-[#17795E]' : 'text-[#222222]'
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {waHref && product.inStock && (
              <div className="mt-3">
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 border border-[#17795E] text-[#17795E] hover:bg-[#F0F9F6] text-xs font-bold uppercase tracking-wide transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Order via WhatsApp</span>
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Customer Reviews */}
        <section
          aria-labelledby="pdp-reviews-heading"
          className="mt-12 pt-8 border-t border-[#EAEAEA] grid grid-cols-1 md:grid-cols-12 gap-8"
        >
          <div className="md:col-span-7 space-y-4">
            <h2
              id="pdp-reviews-heading"
              className="text-lg font-bold text-[#222222]"
            >
              Customer Reviews ({productReviews.length})
            </h2>

            {productReviews.length === 0 ? (
              <p className="text-xs text-[#777777]">
                No reviews yet — be the first customer to rate {product.name}.
              </p>
            ) : (
              <ul className="space-y-3">
                {productReviews.map((review) => (
                  <li
                    key={review.id}
                    className="bg-[#FAFAFA] border border-[#EAEAEA] p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#222222]">
                        {review.author}
                      </span>
                      <div className="flex items-center gap-0.5 text-[#F59E0B]">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= review.rating
                                ? 'fill-[#F59E0B] text-[#F59E0B]'
                                : 'text-[#DCDCDC]'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-[#777777] leading-relaxed">
                      {review.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form
            onSubmit={handleReviewSubmit}
            noValidate
            className="md:col-span-5 bg-[#FAFAFA] border border-[#EAEAEA] p-5 space-y-3"
          >
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#222222]">
              Write a Review
            </h3>

            <div>
              <span className="block text-[11px] font-medium text-[#777777] mb-1">
                Your Rating
              </span>
              <div
                className="flex items-center gap-1"
                role="group"
                aria-label="Select star rating"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                    aria-pressed={reviewRating === star}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= reviewRating
                          ? 'fill-[#F59E0B] text-[#F59E0B]'
                          : 'text-[#DCDCDC]'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="review-author"
                className="block text-[11px] font-medium text-[#777777] mb-1"
              >
                Your Name
              </label>
              <input
                id="review-author"
                type="text"
                value={reviewAuthor}
                onChange={(e) => setReviewAuthor(e.target.value)}
                placeholder="Your name"
                className="w-full h-9 px-2.5 text-xs bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
              />
            </div>

            <div>
              <label
                htmlFor="review-comment"
                className="block text-[11px] font-medium text-[#777777] mb-1"
              >
                Your Review
              </label>
              <textarea
                id="review-comment"
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share how this SHPL product worked for you"
                className="w-full p-2.5 text-xs bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
              />
            </div>

            {reviewError && (
              <p className="text-[11px] text-red-700">{reviewError}</p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-[#222222] hover:bg-[#17795E] text-white text-xs font-semibold uppercase tracking-wide transition-colors cursor-pointer"
            >
              Submit Review
            </button>
          </form>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section
            aria-labelledby="related-products-heading"
            className="mt-12 pt-8 border-t border-[#EAEAEA]"
          >
            <h2
              id="related-products-heading"
              className="text-lg font-bold text-[#222222] mb-5"
            >
              Related Products
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-6">
              {relatedProducts.map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  isWishlisted={wishlistIds.includes(item.id)}
                  ratingSummary={getProductRatingSummary(item.id, reviews)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={(p, variantId) => onAddToCart(p, variantId, 1)}
                  onSelectProduct={onSelectProduct}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
