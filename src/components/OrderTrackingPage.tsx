import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  PackageCheck,
  Search,
  Truck,
} from 'lucide-react';
import { formatINR, type OrderRecord } from '../utils/storeLogic';

interface OrderTrackingPageProps {
  orders: OrderRecord[];
  onBackToShop: () => void;
}

const DELIVERY_STAGES = [
  'Order Confirmed',
  'Packed at Tuni Store',
  'Out for Delivery',
  'Delivered',
] as const;

function getActiveStageIndex(status: OrderRecord['status']): number {
  const normalized = String(status || '').trim().toLowerCase();
  if (normalized === 'cancelled') return -1;
  if (normalized === 'delivered') return 3;
  if (normalized === 'out for delivery' || normalized === 'shipped') return 2;
  if (
    normalized === 'packed at tuni store' ||
    normalized === 'packed for dispatch' ||
    normalized === 'packed'
  ) {
    return 1;
  }
  return 0;
}

export function OrderTrackingPage({
  orders,
  onBackToShop,
}: OrderTrackingPageProps) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [remoteOrders, setRemoteOrders] = useState<OrderRecord[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const trimmed = lookupQuery.trim();
    if (!trimmed || (trimmed.length < 4 && trimmed.replace(/\D/g, '').length < 10)) {
      setRemoteOrders([]);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/orders/lookup?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.orders)) {
            setRemoteOrders(data.orders);
          }
        }
      } catch {
        // Ignore network errors
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => window.clearTimeout(timer);
  }, [lookupQuery]);

  // Merge remote PostgreSQL results (more up-to-date status) with local browser orders
  const mergedMap = new Map<string, OrderRecord>();
  for (const localOrder of orders) {
    mergedMap.set(localOrder.orderId, localOrder);
  }
  for (const remoteOrder of remoteOrders) {
    mergedMap.set(remoteOrder.orderId, remoteOrder);
  }
  const allOrders = Array.from(mergedMap.values());

  const trimmedQuery = lookupQuery.trim();
  const filtered = trimmedQuery
    ? allOrders.filter(
        (o) =>
          o.orderId.toLowerCase().includes(trimmedQuery.toLowerCase()) ||
          o.address.phone.includes(trimmedQuery.replace(/\D/g, '') || trimmedQuery)
      )
    : allOrders;

  return (
    <div
      data-testid="order-tracking-page"
      className="bg-white text-[#222222] min-h-[70vh]"
    >
      {/* Breadcrumb & Back Bar */}
      <div className="bg-[#FAFAFA] border-b border-[#EAEAEA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Delivery tracking breadcrumb"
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
              onClick={onBackToShop}
              className="hover:text-[#17795E] transition-colors cursor-pointer"
            >
              Shop
            </button>
            <span aria-hidden="true">&gt;</span>
            <span className="text-[#222222] font-semibold">
              Delivery Details &amp; Orders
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

      {/* Main Content */}
      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 md:py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 mb-8 border-b border-[#EAEAEA]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#17795E]">
              <PackageCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Murari Essentials Dispatch</span>
            </div>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#222222]">
              Check Delivery Details &amp; Orders
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-[#777777]">
              Enter an Order ID (e.g. ME-1042) or 10-digit mobile number to check
              live dispatch status from our Tuni store.
            </p>
          </div>

          <div className="relative w-full md:w-80">
            <label htmlFor="order-lookup" className="sr-only">
              Search by order number or mobile
            </label>
            <Search
              className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="order-lookup"
              type="search"
              value={lookupQuery}
              onChange={(e) => setLookupQuery(e.target.value)}
              placeholder="Order ID (ME-1042) or 10-digit phone"
              className="w-full h-11 pl-9 pr-4 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
            />
          </div>
        </div>

        {searching && (
          <p className="mb-4 text-xs text-[#777777]">Looking up order details...</p>
        )}

        {filtered.length === 0 ? (
          <div className="bg-[#FAFAFA] border border-[#EAEAEA] p-12 text-center max-w-xl mx-auto">
            <Truck
              className="w-11 h-11 text-[#DCDCDC] mx-auto mb-3"
              aria-hidden="true"
            />
            <h2 className="font-bold text-xl text-[#222222]">
              {trimmedQuery
                ? 'No matching orders found'
                : 'No recent orders on this device'}
            </h2>
            <p className="mt-2 text-xs text-[#777777] leading-relaxed">
              {trimmedQuery
                ? 'Enter the exact Order ID (e.g. ME-1042) or 10-digit mobile number and try again.'
                : 'Complete checkout to place an order, or enter your Order ID / 10-digit phone above to track an existing order.'}
            </p>
            <button
              type="button"
              onClick={onBackToShop}
              className="mt-6 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider px-6 py-3 transition-colors cursor-pointer"
            >
              Browse Shop
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((order) => {
              const activeIdx = getActiveStageIndex(order.status);
              return (
                <article
                  key={order.orderId}
                  className="bg-white border border-[#EAEAEA] p-6 sm:p-8 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAEAEA]">
                    <div>
                      <h2 className="font-bold text-lg text-[#222222]">
                        Order #{order.orderId}
                      </h2>
                      <p className="text-xs text-[#777777] mt-0.5">
                        Placed on{' '}
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 bg-[#F6F6F6] border border-[#EAEAEA] px-3 py-1.5 text-xs font-bold text-[#17795E]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{order.status}</span>
                    </span>
                  </div>

                  {/* Delivery Progress Strip */}
                  {activeIdx === -1 ? (
                    <div className="p-4 border border-red-200 bg-red-50 text-xs font-semibold text-red-700">
                      This order has been cancelled. Contact our Tuni store if you have any questions.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {DELIVERY_STAGES.map((stage, idx) => {
                        const completed = idx <= activeIdx;
                        const current = idx === activeIdx;
                        return (
                          <div
                            key={stage}
                            className={`p-3 border text-xs ${
                              current
                                ? 'bg-[#F6F6F6] border-[#17795E] text-[#222222] font-bold'
                                : completed
                                ? 'bg-[#FAFAFA] border-[#17795E]/40 text-[#222222]'
                                : 'bg-white border-[#EAEAEA] text-[#777777]'
                            }`}
                          >
                            <div className="text-[10px] uppercase tracking-wider text-[#17795E] font-bold mb-0.5">
                              Step 0{idx + 1}
                            </div>
                            {stage}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    {/* Delivery Address */}
                    <div className="md:col-span-5 bg-[#FAFAFA] border border-[#EAEAEA] p-4 space-y-1.5 text-xs text-[#777777]">
                      <div className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[11px] text-[#17795E]">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delivery Details</span>
                      </div>
                      <p className="font-bold text-sm text-[#222222] pt-1">
                        {order.address.fullName}
                      </p>
                      <p className="leading-relaxed">
                        {order.address.addressLine}, {order.address.city},{' '}
                        {order.address.state} — {order.address.postalCode}
                      </p>
                      <p className="tabular-nums">Phone: {order.address.phone}</p>
                      {order.address.email && <p>Email: {order.address.email}</p>}
                      <p className="pt-1 text-[#222222] font-medium">
                        Payment: {order.paymentMethod.toUpperCase()}
                      </p>
                    </div>

                    {/* Items & Totals */}
                    <div className="md:col-span-7 space-y-3">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#222222]">
                        Ordered Items ({order.totals.itemCount})
                      </h3>
                      <ul className="divide-y divide-[#EAEAEA] border-y border-[#EAEAEA] text-xs text-[#222222]">
                        {order.items.map((item) => (
                          <li
                            key={`${item.productId}-${item.variantId}`}
                            className="py-2.5 flex justify-between gap-3"
                          >
                            <span>
                              {item.quantity} × {item.name} ({item.variantLabel})
                            </span>
                            <span className="tabular-nums font-semibold shrink-0">
                              {formatINR(item.unitPrice * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#222222] pt-1">
                        <span>Total Paid / Payable</span>
                        <span className="text-[#17795E] tabular-nums">
                          {formatINR(order.totals.total)}
                        </span>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
