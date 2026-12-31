import {
  CheckCircle2,
  Eye,
  EyeOff,
  FileDown,
  ImagePlus,
  Lock,
  LogOut,
  QrCode,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ORDER_STAGES,
  formatINR,
  type AdminOrderRecord,
  type OrderStatus,
  type Product,
  type SiteNotice,
} from '../../shared/catalog';
import {
  claimAdminCredentials,
  deleteAdminOrder,
  fetchAdminOrders,
  fetchAdminStatus,
  fetchPaymentSettings,
  loginAdmin,
  logoutAdmin,
  updateOrderStatus,
  updatePaymentSettings,
} from '../utils/api';
import { formatDateTime, isValidUpiId } from '../utils/format';
import { downloadAllOrdersPdf, downloadOrderPdf } from '../utils/orderPdf';
import { AdminNoticeTab } from './AdminNoticeTab';
import { AdminProductsTab } from './AdminProductsTab';

interface AdminPanelProps {
  token: string | null;
  onTokenChange: (token: string | null) => void;
  products: Product[];
  onProductsChange: (products: Product[]) => void;
  onNoticeChange: (notice: SiteNotice) => void;
  onOrdersUpdated?: () => void;
  onOpenTrack: (orderId: string) => void;
}

export function AdminPanel({
  token,
  onTokenChange: setToken,
  products,
  onProductsChange,
  onNoticeChange,
  onOrdersUpdated,
  onOpenTrack,
}: AdminPanelProps) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [orders, setOrders] = useState<AdminOrderRecord[]>([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    activeOrders: 0,
    deliveredOrders: 0,
  });
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [activeTab, setActiveTab] = useState<'orders' | 'products' | 'payment' | 'notice'>('orders');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Payment Settings state (UPI ID + QR Code image)
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [payUpiId, setPayUpiId] = useState('');
  const [payMerchantName, setPayMerchantName] = useState('SWEET CRUMBS BY SADHANA');
  const [payNote, setPayNote] = useState(
    'Scan the QR code or pay using the UPI ID below, then enter your UPI ID to confirm.'
  );
  const [payQrDataUrl, setPayQrDataUrl] = useState<string | null>(null);
  const [payUpdatedAt, setPayUpdatedAt] = useState<string | null>(null);
  const [payLoading, setPayLoading] = useState(false);
  const [paySaving, setPaySaving] = useState(false);
  const [payFeedback, setPayFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  useEffect(() => {
    fetchAdminStatus()
      .then((res) => setConfigured(res.configured))
      .catch(() => setConfigured(true));
  }, []);

  const loadOrders = useCallback(async (authToken: string) => {
    setLoadingOrders(true);
    setActionError(null);
    try {
      const data = await fetchAdminOrders(authToken);
      setOrders(data.orders);
      setSummary(data.summary);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load orders.';
      if (/auth|session|expired/i.test(message)) {
        setToken(null);
      }
      setActionError(message);
    } finally {
      setLoadingOrders(false);
    }
  }, [setToken]);

  const loadPaymentSettings = useCallback(async () => {
    setPayLoading(true);
    try {
      const settings = await fetchPaymentSettings();
      setPayUpiId(settings.upiId);
      setPayMerchantName(settings.merchantName);
      setPayNote(settings.paymentNote);
      setPayQrDataUrl(settings.qrCodeDataUrl);
      setPayUpdatedAt(settings.updatedAt);
    } catch {
      // leave defaults if fetch fails
    } finally {
      setPayLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      loadOrders(token);
      loadPaymentSettings();
    }
  }, [token, loadOrders, loadPaymentSettings]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const cleanUser = username.trim();
      if (!/^[a-zA-Z0-9._-]{3,40}$/.test(cleanUser)) {
        setAuthError('Username must be 3–40 characters (letters, numbers, dot, underscore, or hyphen).');
        setAuthBusy(false);
        return;
      }
      if (configured === false) {
        if (password.length < 6) {
          setAuthError('Choose a password with at least 6 characters.');
          setAuthBusy(false);
          return;
        }
        if (password !== confirmPassword) {
          setAuthError('Passwords do not match.');
          setAuthBusy(false);
          return;
        }
        const res = await claimAdminCredentials(cleanUser, password);
        setConfigured(true);
        setToken(res.token);
        setPassword('');
        setConfirmPassword('');
      } else {
        const res = await loginAdmin(cleanUser, password);
        setToken(res.token);
        setPassword('');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await logoutAdmin(token);
    }
    setToken(null);
    setOrders([]);
  };

  const handleStageChange = async (orderId: string, nextStatus: OrderStatus) => {
    if (!token) return;
    setUpdatingId(orderId);
    setActionError(null);
    try {
      const updated = await updateOrderStatus(token, orderId, nextStatus);
      setOrders((prev) => {
        const nextList = prev.map((o) => (o.orderId === orderId ? updated : o));
        setSummary({
          totalOrders: nextList.length,
          totalRevenue: nextList.reduce((s, o) => s + o.total, 0),
          activeOrders: nextList.filter((o) => o.status !== 'delivered').length,
          deliveredOrders: nextList.filter((o) => o.status === 'delivered').length,
        });
        return nextList;
      });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update order status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!token) return;
    setDeletingOrderId(orderId);
    setActionError(null);
    try {
      const res = await deleteAdminOrder(token, orderId);
      setOrders(res.orders);
      setSummary(res.summary);
      setConfirmDeleteOrderId(null);
      onOrdersUpdated?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete order.';
      if (/auth|session|expired/i.test(msg)) setToken(null);
      setActionError(msg);
    } finally {
      setDeletingOrderId(null);
    }
  };

  const handleQrFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPayFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setPayFeedback({
        type: 'error',
        message: 'Please select a PNG, JPG, or WebP image for the QR code.',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 1.4 * 1024 * 1024) {
      setPayFeedback({
        type: 'error',
        message: 'QR code image must be smaller than 1.4 MB.',
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPayQrDataUrl(reader.result);
        setPayFeedback({
          type: 'ok',
          message: 'QR code loaded. Click Save Payment Settings to publish it at checkout.',
        });
      }
    };
    reader.onerror = () => {
      setPayFeedback({ type: 'error', message: 'Could not read the selected image file.' });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSavePaymentSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPayFeedback(null);

    const trimmedUpi = payUpiId.trim();
    if (trimmedUpi && !isValidUpiId(trimmedUpi)) {
      setPayFeedback({
        type: 'error',
        message: 'Please enter a valid UPI ID (example: sadhana@okicici).',
      });
      return;
    }
    if (payMerchantName.trim().length < 2) {
      setPayFeedback({
        type: 'error',
        message: 'Please enter a valid merchant / bakery display name.',
      });
      return;
    }

    setPaySaving(true);
    try {
      const saved = await updatePaymentSettings(token, {
        upiId: trimmedUpi,
        merchantName: payMerchantName.trim(),
        qrCodeDataUrl: payQrDataUrl,
        paymentNote: payNote.trim(),
      });
      setPayUpiId(saved.upiId);
      setPayMerchantName(saved.merchantName);
      setPayNote(saved.paymentNote);
      setPayQrDataUrl(saved.qrCodeDataUrl);
      setPayUpdatedAt(saved.updatedAt);
      setPayFeedback({
        type: 'ok',
        message: 'Payment settings saved. Customers will now see this QR code and UPI ID at checkout.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save payment settings.';
      if (/auth|session|expired/i.test(msg)) setToken(null);
      setPayFeedback({ type: 'error', message: msg });
    } finally {
      setPaySaving(false);
    }
  };

  if (!token) {
    return (
      <section className="mx-auto max-w-md px-4 py-16 sm:px-6 lg:py-24">
        <div className="rounded-xl border border-[#E4E0D8] bg-white p-7 sm:p-8">
          <Lock className="h-6 w-6 text-[#4A1F24]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-medium text-[#1C1917]">
            {configured === false ? 'Set Bakery Admin Login' : 'Admin Login'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#57534E]">
            {configured === false
              ? 'First-run setup: save your admin username and password once. This setup locks automatically after saving.'
              : 'Sign in with your admin username and password to manage orders and live delivery tracking.'}
          </p>

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="admin-user" className="block text-xs font-medium text-[#57534E]">
                Admin Username
              </label>
              <input
                id="admin-user"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                placeholder="Enter username"
                className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
              />
            </div>

            <div>
              <label htmlFor="admin-pass" className="block text-xs font-medium text-[#57534E]">
                {configured === false ? 'New Password (min 6 characters)' : 'Password'}
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={configured === false ? 'new-password' : 'current-password'}
                  placeholder="Enter password"
                  className="w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 pr-11 text-sm text-[#1C1917]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#78716C] hover:text-[#1C1917]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {configured === false && (
              <div>
                <label htmlFor="admin-pass-confirm" className="block text-xs font-medium text-[#57534E]">
                  Confirm Password
                </label>
                <input
                  id="admin-pass-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Re-enter password"
                  className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="rounded-lg bg-[#9B1C1C]/8 px-3 py-2 text-xs font-medium text-[#9B1C1C]">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authBusy || configured === null}
              className="flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
            >
              {authBusy
                ? 'Please wait…'
                : configured === false
                ? 'Save Credentials & Open Admin'
                : 'Sign In'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  const filteredOrders = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const needle = search.trim().toLowerCase();
    const matchSearch =
      !needle ||
      o.orderId.toLowerCase().includes(needle) ||
      o.customerName.toLowerCase().includes(needle) ||
      o.phone.includes(needle);
    return matchStatus && matchSearch;
  });

  return (
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E0D8] pb-6">
        <div>
          <p className="text-xs font-medium text-[#57534E]">Bakery Operations</p>
          <h1 className="mt-1 font-display text-3xl font-medium text-[#1C1917]">
            {activeTab === 'orders'
              ? 'Order Manager'
              : activeTab === 'products'
              ? 'Products & Prices'
              : activeTab === 'notice'
              ? 'Live Notice'
              : 'Payment Settings'}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] p-1" role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'orders'}
              onClick={() => setActiveTab('orders')}
              className={`min-h-[36px] cursor-pointer rounded-md px-3.5 text-xs font-medium whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Orders
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'products'}
              onClick={() => setActiveTab('products')}
              className={`min-h-[36px] cursor-pointer rounded-md px-3.5 text-xs font-medium whitespace-nowrap ${
                activeTab === 'products'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Products &amp; Prices
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'payment'}
              onClick={() => setActiveTab('payment')}
              className={`min-h-[36px] cursor-pointer rounded-md px-3.5 text-xs font-medium whitespace-nowrap ${
                activeTab === 'payment'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Payment QR &amp; UPI
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'notice'}
              onClick={() => setActiveTab('notice')}
              className={`min-h-[36px] cursor-pointer rounded-md px-3.5 text-xs font-medium whitespace-nowrap ${
                activeTab === 'notice'
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              Live Notice
            </button>
          </div>

          {activeTab === 'orders' && (
            <>
              <button
                type="button"
                disabled={orders.length === 0}
                onClick={() => downloadAllOrdersPdf(orders)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download All PDF</span>
              </button>
              <button
                type="button"
                onClick={() => loadOrders(token)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {activeTab === 'products' ? (
        <AdminProductsTab
          token={token}
          products={products}
          onProductsChange={onProductsChange}
          onAuthExpired={() => setToken(null)}
        />
      ) : activeTab === 'notice' ? (
        <AdminNoticeTab
          token={token}
          onNoticeChange={onNoticeChange}
          onAuthExpired={() => setToken(null)}
        />
      ) : activeTab === 'payment' ? (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSavePaymentSettings}
            className="space-y-6 rounded-xl border border-[#E4E0D8] bg-white p-6 sm:p-8 lg:col-span-7"
          >
            <div>
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                UPI ID &amp; QR Code Setup
              </h2>
              <p className="mt-1 text-sm text-[#57534E]">
                Upload or replace your payment QR code and UPI ID. Changes appear instantly inside the customer checkout UPI tab.
              </p>
            </div>

            {payLoading ? (
              <p className="text-sm text-[#57534E]">Loading saved payment settings…</p>
            ) : (
              <>
                <div>
                  <label htmlFor="pay-settings-merchant" className="block text-xs font-medium text-[#57534E]">
                    Payee / Bakery Display Name
                  </label>
                  <input
                    id="pay-settings-merchant"
                    type="text"
                    required
                    maxLength={80}
                    value={payMerchantName}
                    onChange={(e) => setPayMerchantName(e.target.value)}
                    placeholder="SWEET CRUMBS BY SADHANA"
                    className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                  />
                </div>

                <div>
                  <label htmlFor="pay-settings-upi" className="block text-xs font-medium text-[#57534E]">
                    Store UPI ID (GPay / PhonePe / Paytm / BHIM)
                  </label>
                  <input
                    id="pay-settings-upi"
                    type="text"
                    maxLength={100}
                    value={payUpiId}
                    onChange={(e) => setPayUpiId(e.target.value)}
                    placeholder="e.g., sadhana1666@okicici"
                    className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 font-mono text-sm text-[#1C1917]"
                  />
                  <p className="mt-1 text-xs text-[#57534E]">
                    Leave blank if you only want to show your QR code.
                  </p>
                </div>

                <div>
                  <label htmlFor="pay-settings-note" className="block text-xs font-medium text-[#57534E]">
                    Checkout Payment Note
                  </label>
                  <textarea
                    id="pay-settings-note"
                    rows={2}
                    maxLength={180}
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
                    placeholder="Scan the QR code or pay via UPI ID below."
                    className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-[#57534E]">Payment QR Code Image</span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrFileChange}
                    className="hidden"
                  />

                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-[#1C1917] bg-white px-4 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                    >
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>{payQrDataUrl ? 'Change QR Code' : 'Upload QR Code'}</span>
                    </button>

                    {payQrDataUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayQrDataUrl(null);
                          setPayFeedback({
                            type: 'ok',
                            message: 'QR code removed. Click Save Payment Settings to confirm.',
                          });
                        }}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-medium text-[#9B1C1C] hover:bg-[#9B1C1C]/5"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove QR</span>
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-[#57534E]">
                    Supports PNG, JPG, or WebP up to 1.4 MB.
                  </p>
                </div>

                {payFeedback && (
                  <p
                    role="status"
                    className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium ${
                      payFeedback.type === 'ok'
                        ? 'bg-[#2F5233]/10 text-[#2F5233]'
                        : 'bg-[#9B1C1C]/8 text-[#9B1C1C]'
                    }`}
                  >
                    {payFeedback.type === 'ok' && (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{payFeedback.message}</span>
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E0D8] pt-5">
                  <span className="text-xs text-[#57534E]">
                    {payUpdatedAt ? `Last updated ${formatDateTime(payUpdatedAt)}` : ''}
                  </span>
                  <button
                    type="submit"
                    disabled={paySaving}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-6 text-sm font-medium text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
                  >
                    {paySaving ? 'Saving…' : 'Save Payment Settings'}
                  </button>
                </div>
              </>
            )}
          </form>

          <aside className="lg:col-span-5">
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-6">
              <p className="text-xs font-medium text-[#57534E]">Customer Checkout Preview</p>
              <div className="mt-4 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] p-5 text-center">
                {payQrDataUrl ? (
                  <div className="mx-auto inline-block overflow-hidden rounded-lg border border-[#E4E0D8] bg-white p-2.5">
                    <img
                      src={payQrDataUrl}
                      alt="Configured payment QR code preview"
                      referrerPolicy="no-referrer"
                      className="h-44 w-44 object-contain"
                    />
                  </div>
                ) : (
                  <div className="mx-auto flex h-44 w-44 flex-col items-center justify-center rounded-lg border border-dashed border-[#D6D1C7] bg-white px-4 text-center text-xs text-[#78716C]">
                    <QrCode className="mb-2 h-8 w-8 text-[#A8A29E]" aria-hidden="true" />
                    <span>No QR code uploaded yet</span>
                  </div>
                )}

                <p className="mt-4 font-display text-base font-medium text-[#1C1917]">
                  {payMerchantName.trim() || 'SWEET CRUMBS BY SADHANA'}
                </p>
                <p className="mt-1 font-mono text-xs text-[#4A1F24]">
                  {payUpiId.trim() || 'No UPI ID configured'}
                </p>
                {payNote.trim() && (
                  <p className="mt-3 text-xs leading-relaxed text-[#57534E]">{payNote.trim()}</p>
                )}
              </div>
            </div>
          </aside>
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <dl className="mt-8 grid grid-cols-2 divide-y divide-[#E4E0D8] rounded-xl border border-[#E4E0D8] bg-white md:grid-cols-4 md:divide-x md:divide-y-0">
        <div className="p-5">
          <dt className="text-xs text-[#57534E]">Total Orders</dt>
          <dd className="mt-1 font-display text-2xl font-medium text-[#1C1917] tabular-nums">
            {summary.totalOrders}
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-xs text-[#57534E]">Order Value</dt>
          <dd className="mt-1 font-display text-2xl font-medium text-[#1C1917] tabular-nums">
            {formatINR(summary.totalRevenue)}
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-xs text-[#57534E]">Active Kitchen Queue</dt>
          <dd className="mt-1 font-display text-2xl font-medium text-[#4A1F24] tabular-nums">
            {summary.activeOrders}
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-xs text-[#57534E]">Delivered</dt>
          <dd className="mt-1 font-display text-2xl font-medium text-[#1C1917] tabular-nums">
            {summary.deliveredOrders}
          </dd>
        </div>
      </dl>

      {/* Filters */}
      <div className="mt-6 flex flex-col justify-between gap-3 md:flex-row md:items-center">
        <div className="relative w-full md:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID, name or phone"
            aria-label="Search orders"
            className="min-h-[40px] w-full rounded-lg border border-[#E4E0D8] bg-white pl-9 pr-3 text-sm text-[#1C1917]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] p-1">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
              statusFilter === 'all' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            All
          </button>
          {ORDER_STAGES.map((stage) => (
            <button
              key={stage.status}
              type="button"
              onClick={() => setStatusFilter(stage.status)}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                statusFilter === stage.status
                  ? 'bg-white text-[#1C1917] shadow-sm'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {stage.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {actionError && (
        <p role="alert" className="mt-4 rounded-lg bg-[#9B1C1C]/8 px-4 py-2.5 text-xs font-medium text-[#9B1C1C]">
          {actionError}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-[#E4E0D8] bg-white">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-b border-[#E4E0D8] bg-[#FAF9F6] text-xs font-semibold text-[#57534E]">
              <th className="px-5 py-3.5">Order</th>
              <th className="px-5 py-3.5">Customer & Address</th>
              <th className="px-5 py-3.5">Items</th>
              <th className="px-5 py-3.5">Payment</th>
              <th className="px-5 py-3.5 text-right">Total</th>
              <th className="px-5 py-3.5">Update Stage</th>
              <th className="px-5 py-3.5 text-right">PDF / Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E4E0D8]">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-sm text-[#57534E]">
                  No orders match your current filter.
                </td>
              </tr>
            ) : (
              filteredOrders.map((order) => {
                const isConfirming = confirmDeleteOrderId === order.orderId;
                const isDeleting = deletingOrderId === order.orderId;
                return (
                <tr key={order.orderId} className="align-top hover:bg-[#FAF9F6]/60">
                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => onOpenTrack(order.orderId)}
                      className="cursor-pointer font-mono text-xs font-medium text-[#4A1F24] underline underline-offset-4"
                    >
                      {order.orderId}
                    </button>
                    <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                      {formatDateTime(order.createdAt)}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-[#1C1917]">{order.customerName}</p>
                    <p className="text-xs text-[#57534E] tabular-nums">{order.phone}</p>
                    <p className="mt-1 max-w-[220px] text-xs text-[#57534E]">
                      {order.address}, {order.city} {order.pincode}
                    </p>
                  </td>
                  <td className="px-5 py-4">
                    <ul className="space-y-1 text-xs text-[#1C1917]">
                      {order.items.map((item, idx) => (
                        <li key={idx}>
                          {item.quantity} × {item.productName}{' '}
                          <span className="text-[#57534E]">({item.variantLabel})</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td className="px-5 py-4 text-xs">
                    <p className="font-medium text-[#1C1917]">
                      {order.payment.status === 'verified' ? 'Paid' : 'COD'}
                    </p>
                    <p className="mt-0.5 text-[#57534E]">{order.payment.detail}</p>
                  </td>
                  <td className="px-5 py-4 text-right font-semibold text-[#1C1917] tabular-nums">
                    {formatINR(order.total)}
                  </td>
                  <td className="px-5 py-4">
                    <select
                      aria-label={`Update status for ${order.orderId}`}
                      value={order.status}
                      disabled={updatingId === order.orderId}
                      onChange={(e) => handleStageChange(order.orderId, e.target.value as OrderStatus)}
                      className="min-h-[38px] w-full min-w-[160px] rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-2.5 text-xs font-medium text-[#1C1917] disabled:opacity-50"
                    >
                      {ORDER_STAGES.map((stage) => (
                        <option key={stage.status} value={stage.status}>
                          {stage.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleDeleteOrder(order.orderId)}
                            className="min-h-[34px] cursor-pointer rounded-lg bg-[#9B1C1C] px-2.5 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting…' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrderId(null)}
                            className="min-h-[34px] cursor-pointer rounded-lg border border-[#E4E0D8] px-2.5 text-xs font-medium text-[#57534E] hover:bg-[#F3F1EC]"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => downloadOrderPdf(order)}
                            aria-label={`Download PDF for ${order.orderId}`}
                            title="Download Order PDF"
                            className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#4A1F24]/30 bg-white px-2.5 text-xs font-medium text-[#4A1F24] hover:bg-[#4A1F24] hover:text-white"
                          >
                            <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>PDF</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteOrderId(order.orderId)}
                            aria-label={`Delete order ${order.orderId}`}
                            title="Delete Order"
                            className="inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white px-2.5 text-[#78716C] hover:border-[#9B1C1C]/40 hover:text-[#9B1C1C]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
        </>
      )}
    </section>
  );
}
