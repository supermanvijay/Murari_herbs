import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  IndianRupee,
  Loader2,
  Lock,
  LogOut,
  Megaphone,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { CategoryId, OfferType, Product } from '../data/catalog';
import {
  CATEGORY_LABELS_MAP,
  DEFAULT_STORE_SETTINGS,
  ORDER_STATUS_OPTIONS,
  PRIMARY_OWNER_EMAIL,
  type CampaignPost,
  type OrderStatus,
  type PromoCodeRule,
  type StoreSettings,
} from '../data/storeDefaults';
import {
  isSupabaseAuthConfigured,
  onSupabaseAuthStateChange,
  sendSupabasePasswordReset,
  signInWithSupabaseEmail,
  signUpWithSupabaseEmail,
  supabaseAuthFetch,
  supabaseSignOut,
  type SupabaseAuthUser,
} from '../lib/supabaseAuth';
import { formatINR, type OrderRecord } from '../utils/storeLogic';
import {
  GalleryImageUploader,
  MultiGalleryImageUploader,
} from './GalleryImageUploader';

interface AdminPageProps {
  onBackToShop: () => void;
  onStorefrontUpdated: () => Promise<void> | void;
}

type AdminTab = 'products' | 'orders' | 'campaigns' | 'settings';

interface ProductFormState {
  id?: string;
  name: string;
  sku: string;
  categoryId: Exclude<CategoryId, 'all'>;
  subCategory: string;
  packSize: string;
  offer: OfferType;
  price: string;
  discountPrice: string;
  stockQuantity: string;
  bv: string;
  featured: boolean;
  inStock: boolean;
  isActive: boolean;
  image: string;
  images: string[];
  shortDescription: string;
  details: string;
}

interface CampaignFormState {
  id?: string;
  ribbon: string;
  offerTag: string;
  title: string;
  tagline: string;
  date: string;
  ctaLabel: string;
  category: CategoryId;
  searchKeyword: string;
  sortOrder: string;
  image: string;
  imageAlt: string;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: '',
  sku: '',
  categoryId: 'wellness',
  subCategory: 'Capsules',
  packSize: '60 Caps',
  offer: 'Single',
  price: '299',
  discountPrice: '',
  stockQuantity: '',
  bv: '0',
  featured: false,
  inStock: true,
  isActive: true,
  image: '',
  images: [],
  shortDescription: '',
  details: '',
};

const EMPTY_CAMPAIGN_FORM: CampaignFormState = {
  ribbon: 'Store Offer',
  offerTag: 'Special Pack',
  title: '',
  tagline: '',
  date: new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }),
  ctaLabel: 'Shop Range',
  category: 'wellness',
  searchKeyword: '',
  sortOrder: '0',
  image: '',
  imageAlt: '',
};

export function AdminPage({
  onBackToShop,
  onStorefrontUpdated,
}: AdminPageProps) {
  const [authUser, setAuthUser] = useState<SupabaseAuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loadingData, setLoadingData] = useState(false);
  const [bannerNotice, setBannerNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignPost[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(
    DEFAULT_STORE_SETTINGS
  );

  // Products filters & editor
  const [productQuery, setProductQuery] = useState('');
  const [productCategory, setProductCategory] = useState<CategoryId>('all');
  const [productPage, setProductPage] = useState(1);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(
    EMPTY_PRODUCT_FORM
  );
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingProductImage, setUploadingProductImage] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [togglingActiveId, setTogglingActiveId] = useState<string | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [restoringCatalog, setRestoringCatalog] = useState(false);

  // Orders filters
  const [orderQuery, setOrderQuery] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Campaigns modal
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [campaignForm, setCampaignForm] = useState<CampaignFormState>(
    EMPTY_CAMPAIGN_FORM
  );
  const [savingCampaign, setSavingCampaign] = useState(false);
  const [uploadingCampaignImage, setUploadingCampaignImage] = useState(false);

  // Settings extra helpers
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoPercent, setNewPromoPercent] = useState('10');
  const [newPromoMax, setNewPromoMax] = useState('250');
  const [newPromoLabel, setNewPromoLabel] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  const notify = (type: 'success' | 'error', text: string) => {
    setBannerNotice({ type, text });
    window.setTimeout(() => {
      setBannerNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const loadOverview = useCallback(async () => {
    setLoadingData(true);
    try {
      const res = await supabaseAuthFetch('/api/admin/overview');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load store admin overview.');
      }
      setProducts(Array.isArray(data.products) ? data.products : []);
      setCampaigns(Array.isArray(data.campaigns) ? data.campaigns : []);
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      if (data.settings) {
        setSettingsForm(data.settings);
      }
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to load admin data.'
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onSupabaseAuthStateChange(async (session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (!user) {
        setIsAdmin(false);
        setCheckingSession(false);
        return;
      }

      setCheckingSession(true);
      try {
        const res = await supabaseAuthFetch('/api/admin/session');
        const data = await res.json();
        if (res.ok && data.isAdmin) {
          setIsAdmin(true);
          await loadOverview();
        } else {
          setIsAdmin(false);
        }
      } catch (err) {
        setIsAdmin(false);
        setAuthError(
          err instanceof Error ? err.message : 'Unable to verify admin access.'
        );
      } finally {
        setCheckingSession(false);
      }
    });
    return () => unsub();
  }, [loadOverview]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthNotice(null);

    const email = loginEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    if (authMode === 'reset') {
      setAuthSubmitting(true);
      try {
        await sendSupabasePasswordReset(email);
        setAuthNotice('Password reset link sent. Please check your inbox.');
      } catch (err) {
        setAuthError(
          err instanceof Error ? err.message : 'Could not send reset email.'
        );
      } finally {
        setAuthSubmitting(false);
      }
      return;
    }

    if (loginPassword.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthSubmitting(true);
    try {
      if (authMode === 'signin') {
        await signInWithSupabaseEmail(email, loginPassword);
      } else {
        const result = await signUpWithSupabaseEmail(email, loginPassword);
        if (result.needsEmailConfirmation) {
          setAuthNotice(
            'Account created! Please check your email to confirm your address, then sign in.'
          );
          setAuthMode('signin');
        }
      }
      setLoginPassword('');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Authentication failed.';
      setAuthError(message);
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await supabaseSignOut();
    setIsAdmin(false);
    setProducts([]);
    setOrders([]);
    setCampaigns([]);
  };

  // Filtered Products + Pagination
  const filteredProducts = useMemo(() => {
    const q = productQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (productCategory !== 'all' && p.categoryId !== productCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.subCategory.toLowerCase().includes(q)
      );
    });
  }, [products, productQuery, productCategory]);

  const PRODUCTS_PER_PAGE = 25;
  const totalProductPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PRODUCTS_PER_PAGE)
  );
  const safeProductPage = Math.min(productPage, totalProductPages);
  const visibleAdminProducts = filteredProducts.slice(
    (safeProductPage - 1) * PRODUCTS_PER_PAGE,
    safeProductPage * PRODUCTS_PER_PAGE
  );

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (orderStatusFilter !== 'all' && order.status !== orderStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        order.orderId.toLowerCase().includes(q) ||
        order.address.fullName.toLowerCase().includes(q) ||
        order.address.phone.includes(q)
      );
    });
  }, [orders, orderQuery, orderStatusFilter]);

  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => String(o.status).toLowerCase() !== 'cancelled')
        .reduce((sum, o) => sum + (o.totals?.total ?? 0), 0),
    [orders]
  );

  const lowStockCount = useMemo(
    () =>
      products.filter(
        (p) =>
          !p.inStock ||
          (typeof p.stockQuantity === 'number' && p.stockQuantity <= 5)
      ).length,
    [products]
  );

  const hiddenCount = useMemo(
    () => products.filter((p) => p.isActive === false).length,
    [products]
  );

  const recentOrders = useMemo(() => orders.slice(0, 3), [orders]);

  const openCreateProduct = () => {
    setProductForm({ ...EMPTY_PRODUCT_FORM });
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    const gallery =
      Array.isArray(product.images) && product.images.length > 0
        ? product.images
        : product.image
        ? [product.image]
        : [];
    const regularPrice =
      product.variants[0]?.mrp && product.variants[0].mrp > 0
        ? product.variants[0].mrp
        : product.variants[0]?.price ?? 0;

    setProductForm({
      id: product.id,
      name: product.name,
      sku: product.sku,
      categoryId: product.categoryId,
      subCategory: product.subCategory,
      packSize: product.variants[0]?.label ?? '1pc',
      offer: product.offer,
      price: String(regularPrice),
      discountPrice: product.discountPrice ? String(product.discountPrice) : '',
      stockQuantity:
        typeof product.stockQuantity === 'number'
          ? String(product.stockQuantity)
          : '',
      bv: String(product.bv ?? 0),
      featured: product.featured,
      inStock: product.inStock,
      isActive: product.isActive !== false,
      image: gallery[0] ?? product.image,
      images: gallery,
      shortDescription: product.shortDescription,
      details: product.details,
    });
    setProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanImages =
      productForm.images.length > 0
        ? productForm.images
        : productForm.image.trim()
        ? [productForm.image.trim()]
        : [];
    if (cleanImages.length === 0) {
      notify('error', 'Please upload at least one product photo from your gallery.');
      return;
    }
    const basePrice = Number(productForm.price);
    if (productForm.discountPrice.trim() !== '') {
      const disc = Number(productForm.discountPrice);
      if (!Number.isFinite(disc) || disc < 0 || disc >= basePrice) {
        notify('error', 'Discount price must be less than the regular price.');
        return;
      }
    }
    setSavingProduct(true);
    try {
      const payload = {
        name: productForm.name,
        sku: productForm.sku,
        categoryId: productForm.categoryId,
        subCategory: productForm.subCategory,
        packSize: productForm.packSize,
        offer: productForm.offer,
        price: basePrice,
        discountPrice:
          productForm.discountPrice.trim() !== ''
            ? Number(productForm.discountPrice)
            : null,
        stockQuantity:
          productForm.stockQuantity.trim() !== ''
            ? Math.max(0, Math.round(Number(productForm.stockQuantity)))
            : null,
        bv: Number(productForm.bv),
        featured: productForm.featured,
        inStock: productForm.inStock,
        isActive: productForm.isActive,
        image: cleanImages[0],
        images: cleanImages,
        shortDescription: productForm.shortDescription,
        details: productForm.details,
      };
      const isEdit = Boolean(productForm.id);
      const url = isEdit
        ? `/api/admin/products/${encodeURIComponent(productForm.id!)}`
        : '/api/admin/products';
      const res = await supabaseAuthFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save product.');

      setProductModalOpen(false);
      await loadOverview();
      await onStorefrontUpdated();
      notify(
        'success',
        isEdit
          ? `Updated "${data.product.name}". Live on storefront.`
          : `Added "${data.product.name}" to top of storefront.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save product.'
      );
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProductActive = async (product: Product) => {
    const nextActive = product.isActive === false;
    setTogglingActiveId(product.id);
    try {
      const res = await supabaseAuthFetch(
        `/api/admin/products/${encodeURIComponent(product.id)}/active`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isActive: nextActive }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not change visibility.');
      await loadOverview();
      await onStorefrontUpdated();
      notify(
        'success',
        nextActive
          ? `"${product.name}" is now visible on the website.`
          : `"${product.name}" is now hidden from the website.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to update visibility.'
      );
    } finally {
      setTogglingActiveId(null);
    }
  };

  const handleBulkDeleteProducts = async () => {
    if (selectedProductIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const res = await supabaseAuthFetch('/api/admin/products/bulk-delete', {
        method: 'POST',
        body: JSON.stringify({ ids: selectedProductIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete selected items.');
      const count = data.count ?? selectedProductIds.length;
      setSelectedProductIds([]);
      setConfirmBulkDelete(false);
      await loadOverview();
      await onStorefrontUpdated();
      notify('success', `Deleted ${count} selected products.`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Bulk delete failed.'
      );
    } finally {
      setBulkDeleting(false);
    }
  };

  const toggleSelectProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    const visibleIds = visibleAdminProducts.map((p) => p.id);
    const allSelected =
      visibleIds.length > 0 && visibleIds.every((id) => selectedProductIds.includes(id));
    if (allSelected) {
      setSelectedProductIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedProductIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    try {
      const res = await supabaseAuthFetch(
        `/api/admin/products/${encodeURIComponent(product.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete product.');
      setSelectedProductIds((prev) => prev.filter((id) => id !== product.id));
      await loadOverview();
      await onStorefrontUpdated();
      notify('success', `Removed "${product.name}".`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to delete product.'
      );
    }
  };

  const handleDeleteAllProducts = async () => {
    try {
      const res = await supabaseAuthFetch('/api/admin/products', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not clear products.');
      setConfirmDeleteAll(false);
      setSelectedProductIds([]);
      await loadOverview();
      await onStorefrontUpdated();
      notify('success', 'All products removed from the store catalog.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to delete products.'
      );
    }
  };

  const handleRestoreDefaultProducts = async () => {
    setRestoringCatalog(true);
    try {
      const res = await supabaseAuthFetch('/api/admin/products/restore', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not restore products.');
      await loadOverview();
      await onStorefrontUpdated();
      notify(
        'success',
        `Restored ${data.count ?? 324} SHPL catalog products to the store.`
      );
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to restore products.'
      );
    } finally {
      setRestoringCatalog(false);
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await supabaseAuthFetch(
        `/api/admin/orders/${encodeURIComponent(orderId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: nextStatus }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status.');
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? data.order : o))
      );
      notify('success', `Order #${orderId} updated to "${nextStatus}".`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Could not update order.'
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const openCreateCampaign = () => {
    setCampaignForm({
      ...EMPTY_CAMPAIGN_FORM,
      sortOrder: String(campaigns.length),
    });
    setCampaignModalOpen(true);
  };

  const openEditCampaign = (post: CampaignPost) => {
    setCampaignForm({
      id: post.id,
      ribbon: post.ribbon,
      offerTag: post.offerTag,
      title: post.title,
      tagline: post.tagline,
      date: post.date,
      ctaLabel: post.ctaLabel,
      category: post.category,
      searchKeyword: post.searchKeyword ?? '',
      sortOrder: String(post.sortOrder),
      image: post.image,
      imageAlt: post.imageAlt,
    });
    setCampaignModalOpen(true);
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campaignForm.image.trim()) {
      notify('error', 'Please upload a banner photo from your gallery.');
      return;
    }
    setSavingCampaign(true);
    try {
      const isEdit = Boolean(campaignForm.id);
      const url = isEdit
        ? `/api/admin/campaigns/${encodeURIComponent(campaignForm.id!)}`
        : '/api/admin/campaigns';
      const res = await supabaseAuthFetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        body: JSON.stringify({
          ...campaignForm,
          sortOrder: Number(campaignForm.sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save campaign.');

      setCampaignModalOpen(false);
      await loadOverview();
      await onStorefrontUpdated();
      notify('success', `Saved campaign "${data.campaign.title}".`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save campaign.'
      );
    } finally {
      setSavingCampaign(false);
    }
  };

  const handleDeleteCampaign = async (post: CampaignPost) => {
    try {
      const res = await supabaseAuthFetch(
        `/api/admin/campaigns/${encodeURIComponent(post.id)}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete campaign.');
      await loadOverview();
      await onStorefrontUpdated();
      notify('success', `Deleted campaign "${post.title}".`);
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to delete campaign.'
      );
    }
  };

  const handleAddPromoCode = () => {
    const code = newPromoCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (code.length < 2) {
      notify('error', 'Promo code must be at least 2 alphanumeric characters.');
      return;
    }
    const percent = Math.min(90, Math.max(1, Math.round(Number(newPromoPercent) || 10)));
    const maxDiscount = Math.max(0, Math.round(Number(newPromoMax) || 250));
    const label =
      newPromoLabel.trim() || `${percent}% off (up to ₹${maxDiscount})`;

    const nextPromo: PromoCodeRule = { code, percent, maxDiscount, label };
    setSettingsForm((prev) => ({
      ...prev,
      promoCodes: { ...prev.promoCodes, [code]: nextPromo },
    }));
    setNewPromoCode('');
    setNewPromoLabel('');
  };

  const handleRemovePromoCode = (code: string) => {
    setSettingsForm((prev) => {
      const next = { ...prev.promoCodes };
      delete next[code];
      return { ...prev, promoCodes: next };
    });
  };

  const handleAddAdminEmail = () => {
    const email = newAdminEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notify('error', 'Enter a valid email address.');
      return;
    }
    if (!settingsForm.adminEmails.includes(email)) {
      setSettingsForm((prev) => ({
        ...prev,
        adminEmails: [...prev.adminEmails, email],
      }));
    }
    setNewAdminEmail('');
  };

  const handleRemoveAdminEmail = (email: string) => {
    if (email.toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase()) {
      notify('error', 'Primary store owner email cannot be removed.');
      return;
    }
    setSettingsForm((prev) => ({
      ...prev,
      adminEmails: prev.adminEmails.filter((e) => e !== email),
    }));
  };

  const handleSaveAllSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await supabaseAuthFetch('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(settingsForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save settings.');
      setSettingsForm(data.settings);
      await onStorefrontUpdated();
      notify('success', 'Store, About page & Promo settings saved live.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Failed to save settings.'
      );
    } finally {
      setSavingSettings(false);
    }
  };

  // Auth Gate States
  if (!authReady || checkingSession) {
    return (
      <div
        data-testid="admin-page"
        className="bg-[#FAFAFA] min-h-[70vh] flex items-center justify-center px-4 py-16"
      >
        <div className="bg-white border border-[#EAEAEA] p-8 max-w-md w-full text-center space-y-3">
          <ShieldCheck className="w-9 h-9 text-[#17795E] mx-auto" aria-hidden="true" />
          <h1 className="text-lg font-bold text-[#222222]">
            Verifying Store Admin Access
          </h1>
          <p className="text-xs text-[#777777]">
            Checking your Supabase session credentials...
          </p>
        </div>
      </div>
    );
  }

  if (!authUser) {
    const configured = isSupabaseAuthConfigured();
    return (
      <div
        data-testid="admin-page"
        className="bg-[#FAFAFA] min-h-[70vh] flex items-center justify-center px-4 py-16"
      >
        <div className="bg-white border border-[#EAEAEA] p-8 max-w-md w-full space-y-6">
          <div className="flex items-start gap-3 pb-4 border-b border-[#EAEAEA]">
            <span className="w-10 h-10 bg-[#17795E] text-white flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#17795E]">
                Supabase Auth · Authorised Control
              </span>
              <h1 className="text-xl font-extrabold text-[#222222] tracking-tight">
                Store Admin Panel
              </h1>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-[#555555] leading-relaxed">
            {authMode === 'signin' &&
              'Sign in with your authorised Supabase admin email and password to manage products, stock, images, offers, and orders live across all phones.'}
            {authMode === 'signup' &&
              'First-time setup: create a Supabase Auth account for an authorised admin email (such as the store owner email) to unlock admin access.'}
            {authMode === 'reset' &&
              'Enter your admin email address and we will send a password reset link via Supabase Auth.'}
          </p>

          {!configured && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 px-3 py-2.5 leading-relaxed">
              Supabase client environment variables (
              <code className="font-semibold">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code>
              ) are not configured yet. Add them in Settings &rarr; Secrets and
              restart the app.
            </div>
          )}

          {authError && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2">
              {authError}
            </p>
          )}

          {authNotice && (
            <p role="status" className="text-xs text-[#17795E] bg-[#F0F9F6] border border-[#17795E]/30 px-3 py-2">
              {authNotice}
            </p>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="admin-login-email"
                className="block text-xs font-semibold text-[#222222] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-login-email"
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={PRIMARY_OWNER_EMAIL}
                className="w-full h-11 px-3 bg-white border border-[#E5E5E5] text-sm text-[#222222] focus:outline-none focus:border-[#17795E]"
              />
            </div>

            {authMode !== 'reset' && (
              <div>
                <label
                  htmlFor="admin-login-password"
                  className="block text-xs font-semibold text-[#222222] mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="admin-login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={
                      authMode === 'signin' ? 'current-password' : 'new-password'
                    }
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-11 pl-3 pr-10 bg-white border border-[#E5E5E5] text-sm text-[#222222] focus:outline-none focus:border-[#17795E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#222222] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting || !configured}
              className="w-full py-3.5 px-5 bg-[#17795E] hover:bg-[#125E49] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {authSubmitting && (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>
                {authSubmitting
                  ? 'Please wait...'
                  : authMode === 'signin'
                  ? 'Sign In to Admin Panel'
                  : authMode === 'signup'
                  ? 'Create Admin Account'
                  : 'Send Reset Link'}
              </span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#555555] pt-1 border-t border-[#EAEAEA]">
            {authMode === 'signin' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className="hover:text-[#17795E] font-medium cursor-pointer"
                >
                  First time? Create account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('reset');
                    setAuthError(null);
                    setAuthNotice(null);
                  }}
                  className="hover:text-[#17795E] font-medium cursor-pointer"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('signin');
                  setAuthError(null);
                  setAuthNotice(null);
                }}
                className="hover:text-[#17795E] font-medium cursor-pointer"
              >
                Back to sign in
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onBackToShop}
            className="w-full py-3 px-5 bg-white border border-[#E5E5E5] hover:border-[#17795E] text-[#222222] text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Storefront</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        data-testid="admin-page"
        className="bg-[#FAFAFA] min-h-[70vh] flex items-center justify-center px-4 py-16"
      >
        <div className="bg-white border border-[#EAEAEA] p-8 max-w-md w-full space-y-5">
          <div className="flex items-start gap-3 pb-4 border-b border-[#EAEAEA]">
            <ShieldAlert
              className="w-8 h-8 text-red-700 shrink-0"
              aria-hidden="true"
            />
            <div>
              <h1 className="text-lg font-extrabold text-[#222222]">
                Admin Access Restricted
              </h1>
              <p className="text-xs text-[#777777] mt-0.5 break-all">
                Signed in as {authUser.email}
              </p>
            </div>
          </div>

          <p className="text-xs text-[#555555] leading-relaxed">
            This Supabase account is not on the authorised store admin list.
            Please sign in with{' '}
            <span className="font-semibold">{PRIMARY_OWNER_EMAIL}</span> or ask
            the store owner to add your email in Settings /{' '}
            <code className="font-semibold">admin_users</code>.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={handleSignOut}
              className="flex-1 py-3 px-4 bg-[#222222] hover:bg-[#17795E] text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              Sign Out &amp; Switch
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="flex-1 py-3 px-4 bg-white border border-[#E5E5E5] text-[#222222] text-xs font-semibold uppercase tracking-wider cursor-pointer"
            >
              Back to Shop
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="admin-page"
      className="bg-[#FAFAFA] text-[#222222] min-h-[75vh]"
    >
      {/* Admin Top Header */}
      <div className="bg-white border-b border-[#EAEAEA]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#17795E]">
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Admin Workspace · {authUser.email}</span>
            </div>
            <h1 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-[#222222]">
              {settingsForm.storeName} — Full Store Control
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadOverview}
              disabled={loadingData}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackToShop}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold text-[#222222] hover:text-[#17795E] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>View Storefront</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#222222] hover:bg-[#17795E] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1320px] mx-auto px-4 sm:px-8 py-8 space-y-6">
        {/* Feedback Notice */}
        {bannerNotice && (
          <div
            role="status"
            className={`px-4 py-3 border text-xs font-semibold flex items-center justify-between gap-3 ${
              bannerNotice.type === 'success'
                ? 'bg-[#F0F9F6] border-[#17795E] text-[#17795E]'
                : 'bg-red-50 border-red-300 text-red-800'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              {bannerNotice.text}
            </span>
            <button
              type="button"
              onClick={() => setBannerNotice(null)}
              aria-label="Dismiss notification"
              className="p-1 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* 4 Single-Elevation KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#EAEAEA] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#777777]">
              <span>Catalog Products</span>
              <Package className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#222222] tabular-nums">
              {products.length}
            </div>
            {hiddenCount > 0 && (
              <p className="mt-1 text-[11px] text-[#777777]">
                {hiddenCount} hidden from website
              </p>
            )}
          </div>

          <div className="bg-white border border-[#EAEAEA] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#777777]">
              <span>Customer Orders</span>
              <Truck className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#222222] tabular-nums">
              {orders.length}
            </div>
          </div>

          <div className="bg-white border border-[#EAEAEA] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#777777]">
              <span>Total Revenue</span>
              <IndianRupee className="w-4 h-4 text-[#17795E]" aria-hidden="true" />
            </div>
            <div className="mt-2 text-2xl font-extrabold text-[#17795E] tabular-nums">
              {formatINR(totalRevenue)}
            </div>
          </div>

          <div className="bg-white border border-[#EAEAEA] p-4 sm:p-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#777777]">
              <span>Low / Out of Stock</span>
              <AlertTriangle
                className={`w-4 h-4 ${
                  lowStockCount > 0 ? 'text-amber-600' : 'text-[#17795E]'
                }`}
                aria-hidden="true"
              />
            </div>
            <div
              className={`mt-2 text-2xl font-extrabold tabular-nums ${
                lowStockCount > 0 ? 'text-amber-700' : 'text-[#222222]'
              }`}
            >
              {lowStockCount}
            </div>
          </div>
        </div>

        {/* Recent Orders Strip */}
        {recentOrders.length > 0 && activeTab !== 'orders' && (
          <div className="bg-white border border-[#EAEAEA] p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold uppercase tracking-wider text-[#17795E]">
                Recent Orders
              </span>
              {recentOrders.map((order) => (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="px-2.5 py-1 bg-[#FAFAFA] border border-[#E5E5E5] hover:border-[#17795E] text-[#222222] cursor-pointer"
                >
                  <span className="font-bold">#{order.orderId}</span> ·{' '}
                  {order.address.fullName} · {formatINR(order.totals.total)}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Workspace Tab Navigation */}
        <div
          className="bg-white border border-[#EAEAEA] p-2 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Admin sections"
        >
          {(
            [
              { id: 'products', label: 'Products & Prices', icon: Package },
              { id: 'orders', label: 'Orders & Delivery', icon: Truck },
              { id: 'campaigns', label: 'Recent Posts & Ads', icon: Megaphone },
              { id: 'settings', label: 'Store, About & Promos', icon: Settings },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#17795E] text-white'
                    : 'bg-[#FAFAFA] text-[#222222] hover:bg-[#EAEAEA]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: PRODUCTS CRUD */}
        {activeTab === 'products' && (
          <section className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#EAEAEA]">
              <div className="flex flex-col sm:flex-row gap-3 flex-1">
                <div className="relative flex-1 max-w-md">
                  <Search
                    className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={productQuery}
                    onChange={(e) => {
                      setProductQuery(e.target.value);
                      setProductPage(1);
                    }}
                    placeholder="Search by product name, SKU, or sub-category"
                    className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <select
                  value={productCategory}
                  onChange={(e) => {
                    setProductCategory(e.target.value as CategoryId);
                    setProductPage(1);
                  }}
                  aria-label="Filter by category"
                  className="h-10 px-3 text-xs font-medium bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                >
                  <option value="all">All Categories ({products.length})</option>
                  {Object.entries(CATEGORY_LABELS_MAP).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {products.length === 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreDefaultProducts}
                    disabled={restoringCatalog}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 border border-[#17795E] bg-white hover:bg-[#F1F8F5] text-[#17795E] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${restoringCatalog ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>
                      {restoringCatalog ? 'Restoring...' : 'Restore SHPL Catalog'}
                    </span>
                  </button>
                )}
                {products.length > 0 && !confirmDeleteAll && (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteAll(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 border border-red-300 bg-white hover:bg-red-50 text-red-700 text-xs font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Delete All</span>
                  </button>
                )}
                {confirmDeleteAll && (
                  <div className="inline-flex items-center gap-1.5 border border-red-300 bg-red-50 px-2.5 py-1.5">
                    <span className="text-[11px] font-bold text-red-800">
                      Clear all {products.length}?
                    </span>
                    <button
                      type="button"
                      onClick={handleDeleteAllProducts}
                      className="px-2 py-1 bg-red-700 text-white text-[10px] font-bold uppercase cursor-pointer"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAll(false)}
                      className="px-2 py-1 bg-white border border-[#E5E5E5] text-[#222222] text-[10px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Product</span>
                </button>
              </div>
            </div>

            {selectedProductIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#F0F9F6] border border-[#CFE8DF] text-xs">
                <span className="font-bold text-[#17795E]">
                  {selectedProductIds.length} product{selectedProductIds.length === 1 ? '' : 's'} selected
                </span>
                <div className="flex items-center gap-2">
                  {!confirmBulkDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmBulkDelete(true)}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-red-700 hover:bg-red-800 text-white font-bold uppercase text-[11px] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete Selected</span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={bulkDeleting}
                        onClick={handleBulkDeleteProducts}
                        className="px-3 py-1 bg-red-700 text-white font-bold uppercase text-[11px] cursor-pointer disabled:opacity-60"
                      >
                        {bulkDeleting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmBulkDelete(false)}
                        className="px-2.5 py-1 bg-white border border-[#E5E5E5] text-[#222222] font-semibold text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedProductIds([]);
                      setConfirmBulkDelete(false);
                    }}
                    className="px-2.5 py-1 bg-white border border-[#E5E5E5] text-[#555555] font-semibold text-[11px] cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#EAEAEA] text-[11px] uppercase tracking-wider text-[#777777]">
                    <th className="py-3 pr-2 w-8">
                      <input
                        type="checkbox"
                        aria-label="Select all visible products"
                        checked={
                          visibleAdminProducts.length > 0 &&
                          visibleAdminProducts.every((p) =>
                            selectedProductIds.includes(p.id)
                          )
                        }
                        onChange={toggleSelectAllVisible}
                        className="accent-[#17795E]"
                      />
                    </th>
                    <th className="py-3 pr-3 font-bold">Product</th>
                    <th className="py-3 px-3 font-bold">Category</th>
                    <th className="py-3 px-3 font-bold">Pack &amp; Offer</th>
                    <th className="py-3 px-3 font-bold">Price / BV</th>
                    <th className="py-3 px-3 font-bold">Status</th>
                    <th className="py-3 pl-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEA]">
                  {visibleAdminProducts.map((product) => {
                    const isHidden = product.isActive === false;
                    const isSelected = selectedProductIds.includes(product.id);
                    return (
                      <tr
                        key={product.id}
                        className={`hover:bg-[#FAFAFA] ${isHidden ? 'opacity-65' : ''}`}
                      >
                        <td className="py-3 pr-2">
                          <input
                            type="checkbox"
                            aria-label={`Select ${product.name}`}
                            checked={isSelected}
                            onChange={() => toggleSelectProduct(product.id)}
                            className="accent-[#17795E]"
                          />
                        </td>
                        <td className="py-3 pr-3">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <img
                              src={product.image}
                              alt=""
                              loading="lazy"
                              className="w-10 h-10 object-cover bg-[#F6F6F6] border border-[#EAEAEA] shrink-0"
                            />
                            <div>
                              <div className="font-bold text-[#222222]">
                                {product.name}
                              </div>
                              <div className="text-[11px] text-[#777777] font-mono">
                                {product.sku}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="text-[#222222] font-medium">
                            {product.categoryLabel}
                          </div>
                          <div className="text-[11px] text-[#777777]">
                            {product.subCategory}
                          </div>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <span>{product.variants[0]?.label}</span>
                          <span className="ml-1.5 px-1.5 py-0.5 bg-[#F6F6F6] border border-[#EAEAEA] text-[10px] font-bold">
                            {product.offer}
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          {product.variants[0]?.mrp &&
                          product.variants[0].mrp > product.variants[0].price ? (
                            <div>
                              <span className="text-[10px] text-[#999999] line-through mr-1">
                                {formatINR(product.variants[0].mrp)}
                              </span>
                              <span className="font-bold text-[#17795E]">
                                {formatINR(product.variants[0].price)}
                              </span>
                            </div>
                          ) : (
                            <span className="font-bold text-[#17795E]">
                              {formatINR(product.variants[0]?.price ?? 0)}
                            </span>
                          )}
                          <span className="block text-[11px] text-[#777777]">
                            {product.bv} BV
                          </span>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase ${
                                !product.inStock
                                  ? 'bg-red-50 text-red-700'
                                  : typeof product.stockQuantity === 'number' &&
                                    product.stockQuantity <= 5
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-[#F0F9F6] text-[#17795E]'
                              }`}
                            >
                              {!product.inStock
                                ? 'Out of Stock'
                                : typeof product.stockQuantity === 'number'
                                ? `${product.stockQuantity} in stock`
                                : 'In Stock'}
                            </span>
                            {isHidden && (
                              <span className="inline-block px-2 py-0.5 bg-[#EAEAEA] text-[#555555] text-[10px] font-bold uppercase">
                                Hidden
                              </span>
                            )}
                            {product.featured && (
                              <span className="inline-block px-2 py-0.5 bg-[#222222] text-white text-[10px] font-bold uppercase">
                                Featured
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={togglingActiveId === product.id}
                              onClick={() => handleToggleProductActive(product)}
                              title={isHidden ? 'Show on website' : 'Hide from website'}
                              aria-label={
                                isHidden
                                  ? `Show ${product.name} on website`
                                  : `Hide ${product.name} from website`
                              }
                              className="p-1.5 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-[#555555] hover:text-[#17795E] cursor-pointer disabled:opacity-50"
                            >
                              {isHidden ? (
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditProduct(product)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-[#222222] hover:text-[#17795E] font-semibold cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(product)}
                              aria-label={`Delete ${product.name}`}
                              className="p-1.5 border border-[#E5E5E5] bg-white hover:border-red-600 text-[#777777] hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalProductPages > 1 && (
              <div className="pt-3 border-t border-[#EAEAEA] flex items-center justify-between text-xs text-[#777777]">
                <span className="tabular-nums">
                  Page {safeProductPage} of {totalProductPages} ({filteredProducts.length} items)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={safeProductPage <= 1}
                    onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 border border-[#E5E5E5] bg-white disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safeProductPage >= totalProductPages}
                    onClick={() =>
                      setProductPage((p) => Math.min(totalProductPages, p + 1))
                    }
                    className="px-3 py-1.5 border border-[#E5E5E5] bg-white disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: ORDERS & DELIVERY MANAGEMENT */}
        {activeTab === 'orders' && (
          <section className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row gap-3 pb-4 border-b border-[#EAEAEA]">
              <div className="relative flex-1 max-w-md">
                <Search
                  className="w-4 h-4 text-[#777777] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={orderQuery}
                  onChange={(e) => setOrderQuery(e.target.value)}
                  placeholder="Search by Order ID, customer name, or phone"
                  className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) =>
                  setOrderStatusFilter(e.target.value as 'all' | OrderStatus)
                }
                aria-label="Filter orders by status"
                className="h-10 px-3 text-xs font-medium bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
              >
                <option value="all">All Statuses ({orders.length})</option>
                {ORDER_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            {filteredOrders.length === 0 ? (
              <div className="py-12 text-center text-xs text-[#777777]">
                No customer orders found matching your filter.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredOrders.map((order) => (
                  <article
                    key={order.orderId}
                    className="border border-[#EAEAEA] bg-[#FAFAFA] p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#EAEAEA]">
                      <div>
                        <span className="font-bold text-sm text-[#222222]">
                          Order #{order.orderId}
                        </span>
                        <span className="ml-3 text-xs text-[#777777]">
                          {new Date(order.createdAt).toLocaleString('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <label
                          htmlFor={`order-status-${order.orderId}`}
                          className="text-[11px] font-bold uppercase tracking-wider text-[#777777]"
                        >
                          Dispatch Status
                        </label>
                        <select
                          id={`order-status-${order.orderId}`}
                          value={order.status}
                          disabled={updatingOrderId === order.orderId}
                          onChange={(e) =>
                            handleOrderStatusChange(
                              order.orderId,
                              e.target.value as OrderStatus
                            )
                          }
                          className="h-9 px-3 text-xs font-bold bg-white border border-[#17795E] text-[#17795E] cursor-pointer"
                        >
                          {ORDER_STATUS_OPTIONS.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-5 space-y-1 text-[#555555]">
                        <p className="font-bold text-[#222222]">
                          {order.address.fullName} · {order.address.phone}
                        </p>
                        <p>
                          {order.address.addressLine}, {order.address.city},{' '}
                          {order.address.state} — {order.address.postalCode}
                        </p>
                        <p className="font-medium text-[#222222]">
                          Payment: {order.paymentMethod.toUpperCase()}
                        </p>
                      </div>

                      <div className="md:col-span-7 space-y-2">
                        <ul className="space-y-1">
                          {order.items.map((item) => (
                            <li
                              key={`${item.productId}-${item.variantId}`}
                              className="flex justify-between gap-2 text-[#222222]"
                            >
                              <span>
                                {item.quantity} × {item.name} ({item.variantLabel})
                              </span>
                              <span className="font-semibold tabular-nums">
                                {formatINR(item.unitPrice * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 border-t border-[#EAEAEA] flex justify-between font-bold text-[#222222]">
                          <span>
                            Total ({order.totals.totalBv} BV)
                          </span>
                          <span className="text-[#17795E] tabular-nums">
                            {formatINR(order.totals.total)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB 3: RECENT POSTS & CAMPAIGNS */}
        {activeTab === 'campaigns' && (
          <section className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EAEAEA]">
              <div>
                <h2 className="text-base font-bold text-[#222222]">
                  Recent Posts &amp; Store Campaigns
                </h2>
                <p className="text-xs text-[#777777]">
                  Edit the spotlight advertisement banners shown in Recent Posts.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreateCampaign}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Campaign</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {campaigns.map((post) => (
                <article
                  key={post.id}
                  className="border border-[#EAEAEA] bg-[#FAFAFA] flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-40 bg-[#161E1B] overflow-hidden">
                      <img
                        src={post.image}
                        alt={post.imageAlt}
                        className="w-full h-full object-cover opacity-85"
                      />
                      <span className="absolute top-3 left-3 bg-[#17795E] text-white text-[10px] font-bold uppercase tracking-wider px-2 py-1">
                        {post.ribbon}
                      </span>
                    </div>
                    <div className="p-4 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#17795E] uppercase">
                        {post.offerTag} · {post.date}
                      </div>
                      <h3 className="text-sm font-bold text-[#222222]">
                        {post.title}
                      </h3>
                      <p className="text-xs text-[#777777] line-clamp-2">
                        {post.tagline}
                      </p>
                    </div>
                  </div>
                  <div className="p-4 pt-0 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#777777]">
                      CTA: {post.ctaLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditCampaign(post)}
                        className="px-2.5 py-1.5 border border-[#E5E5E5] bg-white hover:border-[#17795E] text-xs font-semibold cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCampaign(post)}
                        aria-label={`Delete ${post.title}`}
                        className="p-1.5 border border-[#E5E5E5] bg-white hover:border-red-600 text-[#777777] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* TAB 4: STORE, ABOUT & PROMOS */}
        {activeTab === 'settings' && (
          <form
            onSubmit={handleSaveAllSettings}
            className="space-y-6"
          >
            {/* Store & Contact Info */}
            <div className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#222222] pb-3 border-b border-[#EAEAEA]">
                Store Identity, Address &amp; Delivery Rules
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">Store Name</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.storeName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, storeName: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Authorised Tagline</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.tagline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, tagline: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Shop Hero Heading</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.bannerTitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, bannerTitle: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Store Address</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.address}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, address: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Phones (separate with | )
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsForm.phones}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, phones: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Care Email</label>
                  <input
                    type="email"
                    required
                    value={settingsForm.email}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, email: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Store Hours</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.hours}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, hours: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Official SHPL Portal</label>
                  <input
                    type="text"
                    required
                    value={settingsForm.officialPortal}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        officialPortal: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Free Delivery Minimum Order (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.freeShippingThreshold}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        freeShippingThreshold: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Standard Delivery Charge (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={settingsForm.standardShippingFee}
                    onChange={(e) =>
                      setSettingsForm({
                        ...settingsForm,
                        standardShippingFee: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E] tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* About Page Content */}
            <div className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#222222] pb-3 border-b border-[#EAEAEA]">
                About Page &amp; SHPL Company Content
              </h2>
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1">About Intro Summary</label>
                  <textarea
                    rows={2}
                    value={settingsForm.aboutIntro}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, aboutIntro: e.target.value })
                    }
                    className="w-full p-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SHPL Overview Paragraph 1</label>
                  <textarea
                    rows={3}
                    value={settingsForm.shplStory1}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, shplStory1: e.target.value })
                    }
                    className="w-full p-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SHPL Overview Paragraph 2</label>
                  <textarea
                    rows={3}
                    value={settingsForm.shplStory2}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, shplStory2: e.target.value })
                    }
                    className="w-full p-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">SHPL Founded Badge</label>
                    <input
                      type="text"
                      value={settingsForm.shplFounded}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          shplFounded: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Quality Standards Badge</label>
                    <input
                      type="text"
                      value={settingsForm.shplStandards}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          shplStandards: e.target.value,
                        })
                      }
                      className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] focus:outline-none focus:border-[#17795E]"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Promo Codes & Admin Emails */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-[#222222] pb-3 border-b border-[#EAEAEA]">
                  Checkout Promo Codes
                </h2>
                <ul className="space-y-2 text-xs">
                  {Object.values(settingsForm.promoCodes).map((promo) => (
                    <li
                      key={promo.code}
                      className="flex items-center justify-between gap-2 p-2.5 bg-[#FAFAFA] border border-[#EAEAEA]"
                    >
                      <div>
                        <span className="font-bold text-[#17795E]">
                          {promo.code}
                        </span>
                        <span className="ml-2 text-[#555555]">{promo.label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePromoCode(promo.code)}
                        aria-label={`Remove promo ${promo.code}`}
                        className="p-1 text-[#777777] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs">
                  <input
                    type="text"
                    placeholder="CODE"
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value)}
                    className="h-9 px-2.5 bg-[#FAFAFA] border border-[#E5E5E5] uppercase"
                  />
                  <input
                    type="number"
                    placeholder="% Off"
                    value={newPromoPercent}
                    onChange={(e) => setNewPromoPercent(e.target.value)}
                    className="h-9 px-2.5 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                  <input
                    type="number"
                    placeholder="Max ₹"
                    value={newPromoMax}
                    onChange={(e) => setNewPromoMax(e.target.value)}
                    className="h-9 px-2.5 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                  <button
                    type="button"
                    onClick={handleAddPromoCode}
                    className="h-9 px-3 bg-[#222222] hover:bg-[#17795E] text-white font-bold uppercase cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <input
                  type="text"
                  placeholder="Optional promo description (e.g. 15% festive discount)"
                  value={newPromoLabel}
                  onChange={(e) => setNewPromoLabel(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-[#FAFAFA] border border-[#E5E5E5]"
                />
              </div>

              <div className="bg-white border border-[#EAEAEA] p-5 sm:p-6 space-y-4">
                <h2 className="text-base font-bold text-[#222222] pb-3 border-b border-[#EAEAEA]">
                  Authorised Admin Accounts
                </h2>
                <ul className="space-y-2 text-xs">
                  {settingsForm.adminEmails.map((email) => (
                    <li
                      key={email}
                      className="flex items-center justify-between gap-2 p-2.5 bg-[#FAFAFA] border border-[#EAEAEA]"
                    >
                      <span className="font-medium text-[#222222] break-all">
                        {email}
                        {email.toLowerCase() === PRIMARY_OWNER_EMAIL.toLowerCase() && (
                          <span className="ml-2 text-[10px] font-bold uppercase text-[#17795E]">
                            Primary Owner
                          </span>
                        )}
                      </span>
                      {email.toLowerCase() !== PRIMARY_OWNER_EMAIL.toLowerCase() && (
                        <button
                          type="button"
                          onClick={() => handleRemoveAdminEmail(email)}
                          className="p-1 text-[#777777] hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2 pt-2 text-xs">
                  <input
                    type="email"
                    placeholder="Add co-admin email address"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="flex-1 h-9 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                  <button
                    type="button"
                    onClick={handleAddAdminEmail}
                    className="h-9 px-4 bg-[#222222] hover:bg-[#17795E] text-white font-bold uppercase cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#17795E] hover:bg-[#125E49] disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                <Save className="w-4 h-4" aria-hidden="true" />
                <span>
                  {savingSettings ? 'Saving Settings...' : 'Save All Store Settings'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Product"
        >
          <form
            onSubmit={handleSaveProduct}
            className="bg-white max-w-2xl w-full border border-[#EAEAEA] shadow-2xl my-auto max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#222222]">
                {productForm.id ? 'Edit Product Details' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="p-1.5 text-[#777777] hover:text-[#222222] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Product Name</label>
                  <input
                    type="text"
                    required
                    value={productForm.name}
                    onChange={(e) =>
                      setProductForm({ ...productForm, name: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">SKU Code</label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) =>
                      setProductForm({ ...productForm, sku: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] uppercase"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Category</label>
                  <select
                    value={productForm.categoryId}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        categoryId: e.target.value as Exclude<CategoryId, 'all'>,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  >
                    {Object.entries(CATEGORY_LABELS_MAP).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Sub-Category</label>
                  <input
                    type="text"
                    required
                    value={productForm.subCategory}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        subCategory: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Pack Size</label>
                  <input
                    type="text"
                    required
                    value={productForm.packSize}
                    onChange={(e) =>
                      setProductForm({ ...productForm, packSize: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Offer Type</label>
                  <select
                    value={productForm.offer}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        offer: e.target.value as OfferType,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  >
                    <option value="Single">Single Pack</option>
                    <option value="1+1">1+1 Offer</option>
                    <option value="1+2">1+2 Offer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Regular Price (₹)</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={productForm.price}
                    onChange={(e) =>
                      setProductForm({ ...productForm, price: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Discount Price (₹, optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="Leave blank if no discount"
                    value={productForm.discountPrice}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        discountPrice: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Stock Quantity (optional)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 25 (0 = Out of Stock)"
                    value={productForm.stockQuantity}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        stockQuantity: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">BV Points</label>
                  <input
                    type="number"
                    min={0}
                    value={productForm.bv}
                    onChange={(e) =>
                      setProductForm({ ...productForm, bv: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5] tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.inStock}
                    onChange={(e) =>
                      setProductForm({ ...productForm, inStock: e.target.checked })
                    }
                    className="accent-[#17795E]"
                  />
                  <span>In Stock</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.isActive}
                    onChange={(e) =>
                      setProductForm({ ...productForm, isActive: e.target.checked })
                    }
                    className="accent-[#17795E]"
                  />
                  <span>Visible on Website (Active)</span>
                </label>
                <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        featured: e.target.checked,
                      })
                    }
                    className="accent-[#17795E]"
                  />
                  <span>Mark as Featured</span>
                </label>
              </div>

              <MultiGalleryImageUploader
                label="Product Photos (Gallery Upload & Reorder)"
                images={productForm.images}
                folder="products"
                onChange={(images) =>
                  setProductForm((prev) => ({
                    ...prev,
                    images,
                    image: images[0] ?? '',
                  }))
                }
                onUploadingChange={setUploadingProductImage}
              />

              <div>
                <label className="block font-semibold mb-1">Short Summary</label>
                <input
                  type="text"
                  value={productForm.shortDescription}
                  onChange={(e) =>
                    setProductForm({
                      ...productForm,
                      shortDescription: e.target.value,
                    })
                  }
                  placeholder="Optional concise summary"
                  className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Full Product Details</label>
                <textarea
                  rows={3}
                  value={productForm.details}
                  onChange={(e) =>
                    setProductForm({ ...productForm, details: e.target.value })
                  }
                  placeholder="Optional full product description"
                  className="w-full p-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-[#EAEAEA] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="px-4 py-2.5 border border-[#E5E5E5] bg-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingProduct || uploadingProductImage}
                className="px-5 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {uploadingProductImage
                  ? 'Uploading Photo...'
                  : savingProduct
                  ? 'Saving...'
                  : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Campaign Add/Edit Modal */}
      {campaignModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Edit Campaign Post"
        >
          <form
            onSubmit={handleSaveCampaign}
            className="bg-white max-w-xl w-full border border-[#EAEAEA] shadow-2xl my-auto max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-[#EAEAEA] flex items-center justify-between">
              <h2 className="text-base font-bold text-[#222222]">
                {campaignForm.id ? 'Edit Campaign Spotlight' : 'Add Campaign Spotlight'}
              </h2>
              <button
                type="button"
                onClick={() => setCampaignModalOpen(false)}
                className="p-1.5 text-[#777777] hover:text-[#222222] cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold mb-1">Ribbon Tag</label>
                  <input
                    type="text"
                    required
                    value={campaignForm.ribbon}
                    onChange={(e) =>
                      setCampaignForm({ ...campaignForm, ribbon: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Offer Badge</label>
                  <input
                    type="text"
                    required
                    value={campaignForm.offerTag}
                    onChange={(e) =>
                      setCampaignForm({
                        ...campaignForm,
                        offerTag: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Headline Title</label>
                  <input
                    type="text"
                    required
                    value={campaignForm.title}
                    onChange={(e) =>
                      setCampaignForm({ ...campaignForm, title: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1">Tagline / Subtitle</label>
                  <textarea
                    rows={2}
                    required
                    value={campaignForm.tagline}
                    onChange={(e) =>
                      setCampaignForm({ ...campaignForm, tagline: e.target.value })
                    }
                    className="w-full p-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">CTA Button Label</label>
                  <input
                    type="text"
                    required
                    value={campaignForm.ctaLabel}
                    onChange={(e) =>
                      setCampaignForm({
                        ...campaignForm,
                        ctaLabel: e.target.value,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Display Date</label>
                  <input
                    type="text"
                    value={campaignForm.date}
                    onChange={(e) =>
                      setCampaignForm({ ...campaignForm, date: e.target.value })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Target Category</label>
                  <select
                    value={campaignForm.category}
                    onChange={(e) =>
                      setCampaignForm({
                        ...campaignForm,
                        category: e.target.value as CategoryId,
                      })
                    }
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  >
                    <option value="all">All Products</option>
                    {Object.entries(CATEGORY_LABELS_MAP).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">
                    Search Filter Keyword (optional)
                  </label>
                  <input
                    type="text"
                    value={campaignForm.searchKeyword}
                    onChange={(e) =>
                      setCampaignForm({
                        ...campaignForm,
                        searchKeyword: e.target.value,
                      })
                    }
                    placeholder="e.g. Honey"
                    className="w-full h-10 px-3 bg-[#FAFAFA] border border-[#E5E5E5]"
                  />
                </div>
              </div>

              <GalleryImageUploader
                label="Campaign Photo"
                value={campaignForm.image}
                folder="campaigns"
                onChange={(url) =>
                  setCampaignForm((prev) => ({ ...prev, image: url }))
                }
                onUploadingChange={setUploadingCampaignImage}
              />
            </div>

            <div className="px-6 py-4 border-t border-[#EAEAEA] flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCampaignModalOpen(false)}
                className="px-4 py-2.5 border border-[#E5E5E5] bg-white text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCampaign || uploadingCampaignImage}
                className="px-5 py-2.5 bg-[#17795E] hover:bg-[#125E49] text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {uploadingCampaignImage
                  ? 'Uploading Photo...'
                  : savingCampaign
                  ? 'Saving...'
                  : 'Save Campaign'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
