import { useEffect, useState } from 'react';
import { Heart, LogOut, PackageCheck, User, X } from 'lucide-react';

export interface CustomerProfile {
  name: string;
  phone: string;
  email: string;
}

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: CustomerProfile | null;
  onSaveCustomer: (profile: CustomerProfile) => void;
  onSignOut: () => void;
  wishlistCount: number;
  orderCount: number;
  onOpenWishlist: () => void;
  onOpenOrders: () => void;
}

export function AccountModal({
  isOpen,
  onClose,
  customer,
  onSaveCustomer,
  onSignOut,
  wishlistCount,
  orderCount,
  onOpenWishlist,
  onOpenOrders,
}: AccountModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(customer?.name ?? '');
      setPhone(customer?.phone ?? '');
      setEmail(customer?.email ?? '');
      setError(null);
    }
  }, [isOpen, customer]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const digitsPhone = phone.replace(/\D/g, '');
    if (trimmedName.length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (digitsPhone.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    onSaveCustomer({
      name: trimmedName,
      phone: digitsPhone,
      email: email.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white w-full max-w-md border border-[#EAEAEA] shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-[#17795E]" aria-hidden="true" />
            <h2
              id="account-modal-title"
              className="text-lg font-bold text-[#222222]"
            >
              {customer ? 'My Account' : 'Login / Register'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account modal"
            className="p-1.5 text-[#777777] hover:text-[#222222] hover:bg-[#F6F6F6] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {customer ? (
            <div className="space-y-4">
              <div className="bg-[#F6F6F6] border border-[#EAEAEA] p-4">
                <p className="text-sm font-bold text-[#222222]">{customer.name}</p>
                <p className="text-xs text-[#777777] mt-0.5 tabular-nums">
                  {customer.phone}
                  {customer.email ? ` · ${customer.email}` : ''}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenWishlist();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] cursor-pointer"
                >
                  <Heart className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
                  <span>Wishlist ({wishlistCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenOrders();
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-3 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] cursor-pointer"
                >
                  <PackageCheck className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
                  <span>Orders ({orderCount})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSignOut();
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 border border-[#E5E5E5] bg-[#F6F6F6] hover:bg-[#EAEAEA] text-xs font-semibold uppercase tracking-wide text-[#222222] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <p className="text-xs text-[#777777] leading-relaxed">
                Save your details for faster checkout and personalized review attributions.
              </p>

              <div>
                <label
                  htmlFor="account-name"
                  className="block text-xs font-semibold text-[#222222] mb-1"
                >
                  Full Name
                </label>
                <input
                  id="account-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                />
              </div>

              <div>
                <label
                  htmlFor="account-phone"
                  className="block text-xs font-semibold text-[#222222] mb-1"
                >
                  Mobile Number (10 digits)
                </label>
                <input
                  id="account-phone"
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E] tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="account-email"
                  className="block text-xs font-semibold text-[#222222] mb-1"
                >
                  Email Address (optional)
                </label>
                <input
                  id="account-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#E5E5E5] text-[#222222] focus:outline-none focus:border-[#17795E]"
                />
              </div>

              {error && <p className="text-xs text-red-700">{error}</p>}

              <button
                type="submit"
                className="w-full py-3 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wide transition-colors cursor-pointer"
              >
                Continue
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
