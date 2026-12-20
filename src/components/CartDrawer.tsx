import { useEffect } from 'react';
import {
  AlertTriangle,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD } from '../data/catalog';
import type { StoreSettings } from '../data/storeDefaults';
import {
  calculateOrderTotals,
  formatINR,
  type CartItem,
} from '../utils/storeLogic';
import {
  getCartItemKey,
  type ReconciledCartResult,
} from '../utils/realtimeSync';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  cartIssues?: ReconciledCartResult['issuesByKey'];
  hasBlockingIssues?: boolean;
  onRemoveUnavailable?: () => void;
  settings?: StoreSettings;
  onUpdateQuantity: (
    productId: string,
    variantId: string,
    quantity: number
  ) => void;
  onRemoveItem: (productId: string, variantId: string) => void;
  onCheckout: () => void;
}

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  cartIssues = {},
  hasBlockingIssues = false,
  onRemoveUnavailable,
  settings,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
}: CartDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const threshold = settings?.freeShippingThreshold ?? FREE_SHIPPING_THRESHOLD;
  const totals = calculateOrderTotals(cart, '', 'cod', settings);
  const progressPercent = Math.min(
    100,
    threshold > 0 ? Math.round((totals.subtotal / threshold) * 100) : 100
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl border-l border-[#EAEAEA]">
        <div className="px-6 py-4 bg-white border-b border-[#EAEAEA] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-5 h-5 text-[#17795E]" aria-hidden="true" />
            <h2
              id="cart-drawer-title"
              className="font-bold text-lg text-[#222222]"
            >
              Shopping Cart ({totals.itemCount})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping cart"
            className="p-2 text-[#777777] hover:text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F6F6F6] border-b border-[#EAEAEA]">
            <p className="text-xs font-medium text-[#222222] tabular-nums">
              {totals.amountForFreeShipping > 0
                ? `Add ${formatINR(totals.amountForFreeShipping)} more for free delivery.`
                : 'You unlocked free delivery from our Tuni store.'}
            </p>
            <div className="mt-2 h-1.5 bg-[#E5E5E5] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#17795E] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingCart
                className="w-12 h-12 text-[#DCDCDC] mb-3"
                aria-hidden="true"
              />
              <p className="font-bold text-lg text-[#222222]">
                Your cart is empty
              </p>
              <p className="mt-1.5 text-xs text-[#777777] max-w-xs leading-relaxed">
                Browse SHPL Health &amp; Wellness, Personal Care, Home Care,
                Kitchen Care, Agro, Baby, and Lifestyle essentials.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 cursor-pointer"
              >
                Browse Products
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#EAEAEA]">
              {cart.map((item) => {
                const issue =
                  cartIssues[getCartItemKey(item.productId, item.variantId)];
                const isUnavailable =
                  issue?.issue === 'removed' || issue?.issue === 'out_of_stock';
                return (
                <li
                  key={`${item.productId}-${item.variantId}`}
                  className={`py-4 flex gap-4 ${isUnavailable ? 'opacity-80' : ''}`}
                >
                  <img
                    src={item.image}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className={`w-20 h-20 object-cover bg-[#F6F6F6] shrink-0 border border-[#EAEAEA] ${isUnavailable ? 'grayscale' : ''}`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-sm text-[#222222] leading-snug">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                          {item.sku ? `${item.sku} · ` : ''}
                          {item.variantLabel} · {formatINR(item.unitPrice)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onRemoveItem(item.productId, item.variantId)
                        }
                        aria-label={`Remove ${item.name} (${item.variantLabel})`}
                        className="p-1 text-[#777777] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>

                    {issue && (
                      <p
                        className={`mt-2 flex items-start gap-1.5 text-[11px] font-medium px-2 py-1.5 border ${
                          isUnavailable
                            ? 'bg-red-50 border-red-200 text-red-700'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <AlertTriangle
                          className="w-3.5 h-3.5 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{issue.message}</span>
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E5E5E5] bg-white">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.productId,
                              item.variantId,
                              item.quantity - 1
                            )
                          }
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-2 text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <span className="px-3 text-xs font-bold tabular-nums text-[#222222]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateQuantity(
                              item.productId,
                              item.variantId,
                              item.quantity + 1
                            )
                          }
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-2 text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <span className="font-bold text-sm text-[#17795E] tabular-nums">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#EAEAEA] space-y-3">
            {hasBlockingIssues && (
              <div className="bg-red-50 border border-red-200 px-3 py-2.5 space-y-2">
                <p className="text-xs font-medium text-red-700">
                  Some items in your cart are no longer available or out of
                  stock. Please remove them to proceed.
                </p>
                {onRemoveUnavailable && (
                  <button
                    type="button"
                    onClick={onRemoveUnavailable}
                    className="text-xs font-bold text-red-700 underline hover:text-red-900 cursor-pointer"
                  >
                    Remove unavailable items
                  </button>
                )}
              </div>
            )}
            {totals.totalBv > 0 && (
              <div className="flex items-center justify-between text-xs text-[#777777]">
                <span>Total Business Volume (BV)</span>
                <span className="font-semibold text-[#222222] tabular-nums">
                  {totals.totalBv.toLocaleString('en-IN')} BV
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm text-[#777777]">
              <span>Subtotal</span>
              <span className="font-semibold text-[#222222] tabular-nums">
                {formatINR(totals.subtotal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm text-[#777777]">
              <span>Delivery</span>
              <span className="font-medium text-[#222222] tabular-nums">
                {totals.shippingFee === 0
                  ? 'Free'
                  : formatINR(totals.shippingFee)}
              </span>
            </div>
            <div className="pt-2 border-t border-[#EAEAEA] flex items-center justify-between text-base font-bold text-[#222222]">
              <span>Total</span>
              <span className="text-[#17795E] tabular-nums">
                {formatINR(totals.total)}
              </span>
            </div>
            <button
              type="button"
              disabled={hasBlockingIssues}
              onClick={onCheckout}
              className="w-full bg-[#17795E] hover:bg-[#125E49] disabled:bg-[#CCCCCC] disabled:cursor-not-allowed text-white font-bold text-xs tracking-wider uppercase py-3.5 px-5 transition-colors cursor-pointer"
            >
              Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
