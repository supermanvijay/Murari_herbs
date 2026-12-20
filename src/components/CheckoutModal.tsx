import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  MapPin,
  MessageCircle,
  PackageCheck,
  Smartphone,
  Truck,
  X,
} from 'lucide-react';
import {
  DEFAULT_STORE_SETTINGS,
  type StoreSettings,
} from '../data/storeDefaults';
import {
  calculateOrderTotals,
  formatINR,
  validateShippingAddress,
  type AddressValidationErrors,
  type CartItem,
  type OrderRecord,
  type PaymentMethod,
  type ShippingAddress,
} from '../utils/storeLogic';
import {
  getCartItemKey,
  type ReconciledCartResult,
} from '../utils/realtimeSync';
import type { CustomerProfile } from './AccountModal';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  cartIssues?: ReconciledCartResult['issuesByKey'];
  hasBlockingIssues?: boolean;
  customer?: CustomerProfile | null;
  settings?: StoreSettings;
  onOrderPlaced: (order: OrderRecord) => void;
  onOpenOrderTracker: () => void;
}

const INITIAL_ADDRESS: ShippingAddress = {
  fullName: '',
  phone: '',
  email: '',
  addressLine: '',
  city: '',
  state: '',
  postalCode: '',
  notes: '',
};

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function CheckoutModal({
  isOpen,
  onClose,
  cart,
  cartIssues = {},
  hasBlockingIssues = false,
  customer,
  settings = DEFAULT_STORE_SETTINGS,
  onOrderPlaced,
  onOpenOrderTracker,
}: CheckoutModalProps) {
  const [step, setStep] = useState<'address' | 'payment' | 'confirmed'>(
    'address'
  );
  const [address, setAddress] = useState<ShippingAddress>(INITIAL_ADDRESS);
  const [errors, setErrors] = useState<AddressValidationErrors>({});
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoMessage, setPromoMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(
    null
  );

  useEffect(() => {
    if (isOpen && customer) {
      setAddress((prev) => ({
        ...prev,
        fullName: prev.fullName || customer.name,
        phone: prev.phone || customer.phone,
        email: prev.email || customer.email,
      }));
    }
  }, [isOpen, customer]);

  useEffect(() => {
    if (isOpen && cart.length > 0 && step === 'confirmed' && !confirmedOrder) {
      setStep('address');
    }
  }, [isOpen, cart.length, step, confirmedOrder]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totals = calculateOrderTotals(cart, appliedPromo, paymentMethod, settings);
  const availablePromoKeys = Object.keys(settings.promoCodes ?? {});

  const storeWaDigits = ((settings.phones || '').split('|')[0] || '').replace(/\D/g, '');
  const buildWhatsappHref = (
    items: CartItem[],
    orderTotal: number,
    orderId?: string
  ) => {
    if (!storeWaDigits) return '';
    const phone = storeWaDigits.length === 10 ? `91${storeWaDigits}` : storeWaDigits;
    const lines = items.map(
      (i) => `• ${i.quantity} × ${i.name} (${i.variantLabel}) — ${formatINR(i.unitPrice * i.quantity)}`
    );
    const header = orderId
      ? `Hi ${settings.storeName}, I placed Order #${orderId}:`
      : `Hi ${settings.storeName}, I want to place an order:`;
    const body = `${header}\n${lines.join('\n')}\nTotal: ${formatINR(orderTotal)}\nName: ${address.fullName}\nPhone: ${address.phone}\nAddress: ${address.addressLine}, ${address.city}, ${address.state} - ${address.postalCode}`;
    return `https://wa.me/${phone}?text=${encodeURIComponent(body)}`;
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateShippingAddress(address);
    setErrors(validation);
    if (Object.keys(validation).length === 0) {
      setStep('payment');
    }
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setPromoMessage(null);
      return;
    }
    const found = settings.promoCodes?.[code];
    if (found) {
      setAppliedPromo(code);
      setPromoMessage(`Applied ${found.code}: ${found.label}`);
    } else {
      setAppliedPromo('');
      setPromoMessage(
        availablePromoKeys.length > 0
          ? `Code not recognized. Try ${availablePromoKeys.slice(0, 2).join(' or ')}.`
          : 'Promo code not recognized.'
      );
    }
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;
    if (hasBlockingIssues) {
      setSubmitError(
        'One or more items in your cart became unavailable or out of stock. Please close checkout and remove them from your cart.'
      );
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          address,
          paymentMethod,
          promoCode: appliedPromo,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.order) {
        setSubmitError(data.error || 'Could not place order. Please review details.');
        return;
      }
      setConfirmedOrder(data.order);
      setStep('confirmed');
      onOrderPlaced(data.order);
    } catch {
      setSubmitError('Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    setStep('address');
    setConfirmedOrder(null);
    setPromoInput('');
    setAppliedPromo('');
    setPromoMessage(null);
    setSubmitError(null);
    onClose();
  };

  return (
    <div
      data-testid="checkout-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
    >
      <div className="bg-white max-w-3xl w-full shadow-2xl border border-[#EAEAEA] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-4 sm:px-6 py-4 bg-white border-b border-[#EAEAEA] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2
              id="checkout-title"
              className="font-bold text-[16px] sm:text-xl text-[#222222] whitespace-nowrap truncate"
            >
              {step === 'address' && 'Checkout — Delivery Details'}
              {step === 'payment' && 'Checkout — Payment & Summary'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
            {step !== 'confirmed' && (
              <p className="text-[11px] sm:text-xs text-[#17795E] font-medium mt-0.5 leading-snug">
                Step {step === 'address' ? '1' : '2'} of 2 · Dispatch from Murari Essentials, Tuni
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close checkout"
            className="shrink-0 p-2 text-[#777777] hover:text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#FAFAFA]">
          {step === 'address' && (
            <form
              onSubmit={handleContinueToPayment}
              noValidate
              className="grid grid-cols-1 md:grid-cols-12 gap-6"
            >
              <div className="md:col-span-7 space-y-4">
                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-xs font-semibold text-[#222222] mb-1"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    value={address.fullName}
                    onChange={(e) =>
                      setAddress({ ...address, fullName: e.target.value })
                    }
                    placeholder="Ananya Sharma"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-700">{errors.fullName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-xs font-semibold text-[#222222] mb-1"
                    >
                      Mobile Number (10 digits)
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      inputMode="numeric"
                      value={address.phone}
                      onChange={(e) =>
                        setAddress({ ...address, phone: e.target.value })
                      }
                      placeholder="9876543210"
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E] tabular-nums"
                    />
                    {errors.phone && (
                      <p className="mt-1 text-xs text-red-700">{errors.phone}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-xs font-semibold text-[#222222] mb-1"
                    >
                      Email Address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      value={address.email}
                      onChange={(e) =>
                        setAddress({ ...address, email: e.target.value })
                      }
                      placeholder="ananya@example.com"
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-700">{errors.email}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-address"
                    className="block text-xs font-semibold text-[#222222] mb-1"
                  >
                    Street Address &amp; Landmark
                  </label>
                  <input
                    id="checkout-address"
                    type="text"
                    value={address.addressLine}
                    onChange={(e) =>
                      setAddress({ ...address, addressLine: e.target.value })
                    }
                    placeholder="Main Road, Near Sri Rama Theatre"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                  />
                  {errors.addressLine && (
                    <p className="mt-1 text-xs text-red-700">
                      {errors.addressLine}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="checkout-city"
                      className="block text-xs font-semibold text-[#222222] mb-1"
                    >
                      City
                    </label>
                    <input
                      id="checkout-city"
                      type="text"
                      value={address.city}
                      onChange={(e) =>
                        setAddress({ ...address, city: e.target.value })
                      }
                      placeholder="Tuni"
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                    />
                    {errors.city && (
                      <p className="mt-1 text-xs text-red-700">{errors.city}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-state"
                      className="block text-xs font-semibold text-[#222222] mb-1"
                    >
                      State
                    </label>
                    <select
                      id="checkout-state"
                      value={address.state}
                      onChange={(e) =>
                        setAddress({ ...address, state: e.target.value })
                      }
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                    >
                      <option value="">Select state</option>
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    {errors.state && (
                      <p className="mt-1 text-xs text-red-700">{errors.state}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-pin"
                      className="block text-xs font-semibold text-[#222222] mb-1"
                    >
                      PIN Code
                    </label>
                    <input
                      id="checkout-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={address.postalCode}
                      onChange={(e) =>
                        setAddress({ ...address, postalCode: e.target.value })
                      }
                      placeholder="533401"
                      className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E] tabular-nums"
                    />
                    {errors.postalCode && (
                      <p className="mt-1 text-xs text-red-700">
                        {errors.postalCode}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="checkout-notes"
                    className="block text-xs font-semibold text-[#222222] mb-1"
                  >
                    Delivery Instructions (optional)
                  </label>
                  <input
                    id="checkout-notes"
                    type="text"
                    value={address.notes}
                    onChange={(e) =>
                      setAddress({ ...address, notes: e.target.value })
                    }
                    placeholder="Call on arrival"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
              </div>

              <div className="md:col-span-5 bg-white border border-[#EAEAEA] p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-base text-[#222222] pb-3 border-b border-[#EAEAEA]">
                    Cart Summary ({totals.itemCount})
                  </h3>
                  <ul className="mt-3 space-y-2.5 max-h-52 overflow-y-auto">
                    {cart.map((item) => {
                      const issue =
                        cartIssues[
                          getCartItemKey(item.productId, item.variantId)
                        ];
                      return (
                        <li
                          key={`${item.productId}-${item.variantId}`}
                          className="text-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#222222] truncate">
                              {item.quantity} × {item.name} ({item.variantLabel})
                            </span>
                            <span className="font-bold tabular-nums text-[#222222] shrink-0">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                          {issue && (
                            <p
                              className={`text-[11px] font-medium ${
                                issue.issue === 'price_changed'
                                  ? 'text-amber-700'
                                  : 'text-red-700'
                              }`}
                            >
                              {issue.message}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="pt-3 border-t border-[#EAEAEA] space-y-2 text-sm">
                  <div className="flex justify-between text-[#777777]">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium text-[#222222]">
                      {formatINR(totals.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#777777]">
                    <span>Delivery</span>
                    <span className="tabular-nums font-medium text-[#222222]">
                      {totals.shippingFee === 0
                        ? 'Free'
                        : formatINR(totals.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between font-bold text-[#222222] pt-2 border-t border-[#EAEAEA]">
                    <span>Total</span>
                    <span className="text-[#17795E] tabular-nums">
                      {formatINR(totals.total)}
                    </span>
                  </div>
                  {hasBlockingIssues && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-2.5 py-2">
                      Remove unavailable items from your cart before continuing.
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={hasBlockingIssues}
                    className="w-full mt-3 bg-[#17795E] hover:bg-[#125E49] disabled:bg-[#CCCCCC] disabled:cursor-not-allowed text-white font-bold text-xs tracking-wider uppercase py-3.5 px-4 transition-colors cursor-pointer"
                  >
                    Continue to Payment
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 'payment' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-5">
                <div className="bg-white border border-[#EAEAEA] p-4 flex items-start justify-between gap-4">
                  <div className="flex items-start gap-2.5 text-xs text-[#777777]">
                    <MapPin
                      className="w-4 h-4 text-[#17795E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-bold text-[#222222]">
                        {address.fullName} · {address.phone}
                      </p>
                      <p className="mt-0.5">
                        {address.addressLine}, {address.city}, {address.state} —{' '}
                        {address.postalCode}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep('address')}
                    className="text-xs font-bold text-[#17795E] hover:underline shrink-0 cursor-pointer"
                  >
                    Edit
                  </button>
                </div>

                <div>
                  <h3 className="font-bold text-base text-[#222222] mb-3">
                    Payment Method
                  </h3>
                  <div
                    className="space-y-2.5"
                    role="radiogroup"
                    aria-label="Payment method"
                  >
                    <label
                      className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                        paymentMethod === 'cod'
                          ? 'bg-[#F6F6F6] border-[#17795E]'
                          : 'bg-white border-[#EAEAEA] hover:border-[#17795E]/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="cod"
                        checked={paymentMethod === 'cod'}
                        onChange={() => setPaymentMethod('cod')}
                        className="mt-1 accent-[#17795E]"
                      />
                      <Truck
                        className="w-5 h-5 text-[#17795E] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#222222]">
                          Cash on Delivery (COD)
                        </div>
                        <p className="text-xs text-[#777777] mt-0.5">
                          Pay via cash or UPI QR at your doorstep. Zero extra COD fee.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                        paymentMethod === 'upi'
                          ? 'bg-[#F6F6F6] border-[#17795E]'
                          : 'bg-white border-[#EAEAEA] hover:border-[#17795E]/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="upi"
                        checked={paymentMethod === 'upi'}
                        onChange={() => setPaymentMethod('upi')}
                        className="mt-1 accent-[#17795E]"
                      />
                      <Smartphone
                        className="w-5 h-5 text-[#17795E] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#222222]">
                          UPI Instant Pay (GPay / PhonePe / BHIM)
                        </div>
                        <p className="text-xs text-[#777777] mt-0.5">
                          Fast payment verification on store dispatch.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-4 border cursor-pointer transition-colors ${
                        paymentMethod === 'card'
                          ? 'bg-[#F6F6F6] border-[#17795E]'
                          : 'bg-white border-[#EAEAEA] hover:border-[#17795E]/50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="card"
                        checked={paymentMethod === 'card'}
                        onChange={() => setPaymentMethod('card')}
                        className="mt-1 accent-[#17795E]"
                      />
                      <CreditCard
                        className="w-5 h-5 text-[#17795E] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="text-sm font-bold text-[#222222]">
                          Credit / Debit Card
                        </div>
                        <p className="text-xs text-[#777777] mt-0.5">
                          RuPay, Visa, and Mastercard accepted.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="promo-code-input"
                    className="block text-xs font-semibold text-[#222222] mb-1.5"
                  >
                    Promo Code{' '}
                    {availablePromoKeys[0] && (
                      <>
                        (try <span className="font-bold">{availablePromoKeys[0]}</span>)
                      </>
                    )}
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="promo-code-input"
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Enter promo code"
                      className="flex-1 h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] uppercase focus:outline-none focus:border-[#17795E]"
                    />
                    <button
                      type="button"
                      onClick={handleApplyPromo}
                      className="px-4 h-10 text-xs font-bold uppercase tracking-wide bg-[#F6F6F6] hover:bg-[#EAEAEA] text-[#222222] border border-[#E5E5E5] cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>
                  {promoMessage && (
                    <p
                      className={`mt-1.5 text-xs ${
                        totals.appliedPromoCode
                          ? 'text-[#17795E] font-medium'
                          : 'text-red-700'
                      }`}
                    >
                      {promoMessage}
                    </p>
                  )}
                </div>
              </div>

              <div className="md:col-span-5 bg-white border border-[#EAEAEA] p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h3 className="font-bold text-base text-[#222222] pb-3 border-b border-[#EAEAEA]">
                    Order Summary
                  </h3>
                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between text-[#777777]">
                      <span>Items ({totals.itemCount})</span>
                      <span className="tabular-nums font-medium text-[#222222]">
                        {formatINR(totals.subtotal)}
                      </span>
                    </div>
                    {totals.totalBv > 0 && (
                      <div className="flex justify-between text-xs text-[#777777]">
                        <span>Total Business Volume</span>
                        <span className="tabular-nums font-semibold text-[#222222]">
                          {totals.totalBv.toLocaleString('en-IN')} BV
                        </span>
                      </div>
                    )}
                    {totals.discount > 0 && (
                      <div className="flex justify-between text-[#17795E]">
                        <span>Discount ({totals.appliedPromoCode})</span>
                        <span className="tabular-nums font-semibold">
                          −{formatINR(totals.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between text-[#777777]">
                      <span>Delivery</span>
                      <span className="tabular-nums font-medium text-[#222222]">
                        {totals.shippingFee === 0
                          ? 'Free'
                          : formatINR(totals.shippingFee)}
                      </span>
                    </div>
                    <div className="pt-3 border-t border-[#EAEAEA] flex justify-between font-bold text-base text-[#222222]">
                      <span>Total Payable</span>
                      <span className="text-[#17795E] tabular-nums">
                        {formatINR(totals.total)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {submitError && (
                    <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
                      {submitError}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled={submitting || hasBlockingIssues}
                    onClick={handlePlaceOrder}
                    className="w-full bg-[#17795E] hover:bg-[#125E49] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wider uppercase py-3.5 px-4 transition-colors cursor-pointer tabular-nums"
                  >
                    {submitting
                      ? 'Confirming Order...'
                      : `Place Order — ${formatINR(totals.total)}`}
                  </button>
                  {storeWaDigits && (
                    <a
                      href={buildWhatsappHref(cart, totals.total)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-1.5 border border-[#17795E] text-[#17795E] hover:bg-[#F0F9F6] font-bold text-xs uppercase tracking-wider py-2.5 px-4 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Order via WhatsApp</span>
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setStep('address')}
                    className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#777777] hover:text-[#222222] py-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Back to Delivery Details</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="py-4 space-y-6">
              <div className="flex flex-col items-center text-center">
                <CheckCircle2
                  className="w-14 h-14 text-[#17795E] mb-3"
                  aria-hidden="true"
                />
                <h3 className="font-bold text-2xl text-[#222222]">
                  Order #{confirmedOrder.orderId} Confirmed
                </h3>
                <p className="mt-1.5 text-sm text-[#777777]">
                  {confirmedOrder.status} · Estimated delivery within 24–48 hours
                </p>
              </div>

              <div className="bg-white border border-[#EAEAEA] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#17795E]">
                    Delivering To
                  </div>
                  <p className="mt-1 font-bold text-[#222222]">
                    {confirmedOrder.address.fullName}
                  </p>
                  <p className="text-xs text-[#777777] mt-0.5 leading-relaxed">
                    {confirmedOrder.address.addressLine},{' '}
                    {confirmedOrder.address.city},{' '}
                    {confirmedOrder.address.state} —{' '}
                    {confirmedOrder.address.postalCode}
                  </p>
                  <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                    Phone: {confirmedOrder.address.phone}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-[#17795E]">
                    Payment &amp; Receipt
                  </div>
                  <p className="mt-1 font-bold text-[#222222]">
                    {confirmedOrder.paymentMethod === 'cod'
                      ? 'Cash on Delivery (COD)'
                      : confirmedOrder.paymentMethod === 'upi'
                      ? 'UPI Instant Pay'
                      : 'Credit / Debit Card'}
                  </p>
                  <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                    Total Amount: {formatINR(confirmedOrder.totals.total)} (
                    {confirmedOrder.totals.itemCount} items)
                  </p>
                  {confirmedOrder.totals.totalBv > 0 && (
                    <p className="text-xs text-[#17795E] mt-0.5 tabular-nums">
                      Total BV: {confirmedOrder.totals.totalBv.toLocaleString('en-IN')} BV
                    </p>
                  )}
                  {confirmedOrder.totals.appliedPromoCode && (
                    <p className="text-xs text-[#222222] mt-0.5 tabular-nums">
                      Promo {confirmedOrder.totals.appliedPromoCode} saved{' '}
                      {formatINR(confirmedOrder.totals.discount)}
                    </p>
                  )}
                </div>
              </div>

              <div className="bg-white border border-[#EAEAEA] p-5">
                <h4 className="font-bold text-sm text-[#222222] mb-3">
                  Items Ordered
                </h4>
                <ul className="divide-y divide-[#EAEAEA] text-sm">
                  {confirmedOrder.items.map((item) => (
                    <li
                      key={`${item.productId}-${item.variantId}`}
                      className="py-2 flex items-center justify-between gap-4"
                    >
                      <span className="text-[#222222]">
                        {item.quantity} × {item.name} ({item.variantLabel})
                      </span>
                      <span className="font-bold tabular-nums text-[#222222]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                {storeWaDigits && (
                  <a
                    href={buildWhatsappHref(
                      confirmedOrder.items,
                      confirmedOrder.totals.total,
                      confirmedOrder.orderId
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 border border-[#17795E] text-[#17795E] hover:bg-[#F0F9F6] text-xs font-bold uppercase tracking-wide px-5 py-3"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Send on WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    handleResetAndClose();
                    onOpenOrderTracker();
                  }}
                  className="inline-flex items-center gap-2 bg-[#F6F6F6] hover:bg-[#EAEAEA] text-[#222222] border border-[#E5E5E5] text-xs font-bold uppercase tracking-wide px-5 py-3 cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
                  <span>Check Delivery Details</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wide px-6 py-3 cursor-pointer"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
