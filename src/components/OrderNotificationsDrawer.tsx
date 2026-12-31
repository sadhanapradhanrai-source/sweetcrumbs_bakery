import {
  ArrowLeft,
  Bell,
  CheckCheck,
  CreditCard,
  Eye,
  EyeOff,
  FileDown,
  Lock,
  MapPin,
  Package,
  Phone,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  ORDER_STAGES,
  formatINR,
  type AdminOrderRecord,
  type OrderNotificationSummary,
} from '../../shared/catalog';
import { fetchAdminOrders, fetchAdminStatus, loginAdmin } from '../utils/api';
import { formatDateTime } from '../utils/format';
import { downloadOrderPdf } from '../utils/orderPdf';

interface OrderNotificationsDrawerProps {
  open: boolean;
  notifications: OrderNotificationSummary[];
  seenOrderIds: string[];
  adminToken: string | null;
  onAdminTokenChange: (token: string | null) => void;
  onMarkAllRead: () => void;
  onMarkRead: (orderId: string) => void;
  onOpenAdmin: () => void;
  onOpenTrack: (orderId: string) => void;
  onClose: () => void;
}

const PAYMENT_LABELS: Record<string, string> = {
  upi: 'UPI / QR',
  card: 'Card',
  netbanking: 'Net Banking',
  cod: 'Cash on Delivery',
};

export function OrderNotificationsDrawer({
  open,
  notifications,
  seenOrderIds,
  adminToken,
  onAdminTokenChange,
  onMarkAllRead,
  onMarkRead,
  onOpenAdmin,
  onOpenTrack,
  onClose,
}: OrderNotificationsDrawerProps) {
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [adminOrders, setAdminOrders] = useState<AdminOrderRecord[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const [adminConfigured, setAdminConfigured] = useState<boolean>(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const loadFullOrders = useCallback(
    async (token: string) => {
      setLoadingDetail(true);
      setDetailError(null);
      try {
        const res = await fetchAdminOrders(token);
        setAdminOrders(res.orders);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to load order details.';
        if (/auth|session|expired/i.test(msg)) {
          onAdminTokenChange(null);
        }
        setDetailError(msg);
      } finally {
        setLoadingDetail(false);
      }
    },
    [onAdminTokenChange]
  );

  useEffect(() => {
    if (!open) {
      setSelectedOrderId(null);
      setAuthError(null);
      setPassword('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    if (adminToken) {
      loadFullOrders(adminToken);
    } else {
      setAdminOrders([]);
      fetchAdminStatus()
        .then((res) => setAdminConfigured(res.configured))
        .catch(() => setAdminConfigured(true));
    }
  }, [open, adminToken, loadFullOrders]);

  if (!open) return null;

  const seenSet = new Set(seenOrderIds);
  const unreadCount = notifications.filter((n) => !seenSet.has(n.orderId)).length;
  const selectedSummary = selectedOrderId
    ? notifications.find((n) => n.orderId === selectedOrderId) ?? null
    : null;
  const selectedOrder = selectedOrderId
    ? adminOrders.find((o) => o.orderId === selectedOrderId) ?? null
    : null;

  const handleSelectOrder = (orderId: string) => {
    onMarkRead(orderId);
    setSelectedOrderId(orderId);
    setAuthError(null);
    if (adminToken) {
      loadFullOrders(adminToken);
    }
  };

  const handleInlineLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const res = await loginAdmin(username.trim(), password);
      onAdminTokenChange(res.token);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Incorrect username or password.');
    } finally {
      setAuthBusy(false);
    }
  };

  const getStageLabel = (status: string) =>
    ORDER_STAGES.find((s) => s.status === status)?.label ?? status;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Order notifications"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-md flex-col border-l border-[#E4E0D8] bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E0D8] bg-[#FAF9F6] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {selectedOrderId ? (
              <button
                type="button"
                onClick={() => setSelectedOrderId(null)}
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white text-[#1C1917] hover:bg-[#F3F1EC]"
                aria-label="Back to notifications"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            ) : (
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4A1F24] text-[#FAF9F6]">
                <Bell className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-medium text-[#1C1917]">
                {selectedOrderId ? selectedOrderId : 'Order Notifications'}
              </h2>
              <p className="text-xs text-[#57534E]">
                {selectedOrderId
                  ? 'Order items, payment & delivery address'
                  : unreadCount > 0
                  ? `${unreadCount} new order${unreadCount === 1 ? '' : 's'}`
                  : 'All caught up'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close notifications"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {!selectedOrderId ? (
            <>
              {notifications.length > 0 && unreadCount > 0 && (
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#4A1F24] hover:underline"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Mark all read</span>
                  </button>
                </div>
              )}

              {notifications.length === 0 ? (
                <div className="mt-10 rounded-xl border border-dashed border-[#D6D1C7] bg-white px-6 py-12 text-center">
                  <Bell className="mx-auto h-7 w-7 text-[#A8A29E]" aria-hidden="true" />
                  <p className="mt-3 font-display text-base font-medium text-[#1C1917]">
                    No order alerts yet
                  </p>
                  <p className="mt-1 text-xs text-[#57534E]">
                    Whenever a customer places an order, it will appear here immediately.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {notifications.map((item) => {
                    const isUnread = !seenSet.has(item.orderId);
                    return (
                      <button
                        key={item.orderId}
                        type="button"
                        onClick={() => handleSelectOrder(item.orderId)}
                        className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                          isUnread
                            ? 'border-[#4A1F24]/35 bg-[#F7EFE2]/70 hover:bg-[#F7EFE2]'
                            : 'border-[#E4E0D8] bg-white hover:bg-[#F3F1EC]/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {isUnread && (
                              <span
                                className="h-2 w-2 shrink-0 rounded-full bg-[#B91C1C]"
                                aria-label="New order"
                              />
                            )}
                            <span className="font-mono text-xs font-semibold text-[#4A1F24]">
                              {item.orderId}
                            </span>
                          </div>
                          <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                            {formatINR(item.total)}
                          </span>
                        </div>

                        <p className="mt-1.5 text-sm font-medium text-[#1C1917]">
                          New order from {item.customerFirstName} · {item.itemCount}{' '}
                          {item.itemCount === 1 ? 'item' : 'items'}
                        </p>

                        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                          <span
                            className={`rounded-full px-2 py-0.5 font-semibold ${
                              item.paymentStatus === 'verified'
                                ? 'bg-[#1B7A43]/12 text-[#1B7A43]'
                                : 'bg-[#8F6A34]/15 text-[#6B4E2E]'
                            }`}
                          >
                            {item.paymentStatus === 'verified'
                              ? `Paid · ${PAYMENT_LABELS[item.paymentMethod] || item.paymentMethod}`
                              : 'Pay on Delivery (COD)'}
                          </span>
                          <span className="rounded-full bg-[#F3F1EC] px-2 py-0.5 font-medium text-[#57534E]">
                            {getStageLabel(item.status)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#57534E]">
                          <span className="tabular-nums">{formatDateTime(item.createdAt)}</span>
                          <span className="font-medium text-[#4A1F24]">
                            View order, payment &amp; address →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          ) : !adminToken ? (
            <div className="space-y-4">
              {selectedSummary && (
                <div className="rounded-xl border border-[#E4E0D8] bg-white p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#4A1F24]">
                      {selectedSummary.orderId}
                    </span>
                    <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                      {formatINR(selectedSummary.total)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#57534E]">
                    {selectedSummary.itemCount} {selectedSummary.itemCount === 1 ? 'item' : 'items'} ·{' '}
                    {selectedSummary.paymentStatus === 'verified' ? 'Paid' : 'COD'} ·{' '}
                    {formatDateTime(selectedSummary.createdAt)}
                  </p>
                </div>
              )}

              <div className="rounded-xl border border-[#E4E0D8] bg-white p-5">
                <div className="flex items-center gap-2 text-[#4A1F24]">
                  <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#1C1917]">
                    Admin Sign-In to View Address &amp; Payment
                  </h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#57534E]">
                  Customer phone numbers, payment details, and delivery addresses are protected. Sign in as admin to view full order details.
                </p>

                {!adminConfigured ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="mt-4 flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519]"
                  >
                    Set Up Admin Login
                  </button>
                ) : (
                  <form onSubmit={handleInlineLogin} className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="notif-admin-user" className="block text-xs font-medium text-[#57534E]">
                        Admin Username
                      </label>
                      <input
                        id="notif-admin-user"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Enter username"
                        className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-sm text-[#1C1917]"
                      />
                    </div>
                    <div>
                      <label htmlFor="notif-admin-pass" className="block text-xs font-medium text-[#57534E]">
                        Password
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="notif-admin-pass"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="current-password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Enter password"
                          className="w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 pr-10 text-sm text-[#1C1917]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-[#78716C] hover:text-[#1C1917]"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {authError && (
                      <p role="alert" className="rounded-lg bg-[#9B1C1C]/8 px-3 py-2 text-xs font-medium text-[#9B1C1C]">
                        {authError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={authBusy}
                      className="flex min-h-[42px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
                    >
                      {authBusy ? 'Signing in…' : 'Sign In & View Order'}
                    </button>
                  </form>
                )}
              </div>
            </div>
          ) : loadingDetail && !selectedOrder ? (
            <p className="py-10 text-center text-sm text-[#57534E]">Loading order details…</p>
          ) : detailError && !selectedOrder ? (
            <p role="alert" className="rounded-lg bg-[#9B1C1C]/8 px-4 py-3 text-xs font-medium text-[#9B1C1C]">
              {detailError}
            </p>
          ) : !selectedOrder ? (
            <p className="py-10 text-center text-sm text-[#57534E]">Order details not found.</p>
          ) : (
            <div className="space-y-4">
              {/* Order Items */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#E4E0D8] pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#4A1F24]">
                    <Package className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Order Summary</span>
                  </div>
                  <span className="rounded-full bg-[#F3F1EC] px-2.5 py-0.5 text-[11px] font-medium text-[#1C1917]">
                    {getStageLabel(selectedOrder.status)}
                  </span>
                </div>

                <ul className="mt-3 divide-y divide-[#E4E0D8]/70 text-xs">
                  {selectedOrder.items.map((item, idx) => (
                    <li key={idx} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1C1917]">
                          {item.quantity} × {item.productName}
                        </p>
                        <p className="text-[#57534E]">{item.variantLabel}</p>
                        {item.cakeMessage && (
                          <p className="mt-0.5 text-[#4A1F24]">Cake note: “{item.cakeMessage}”</p>
                        )}
                      </div>
                      <span className="shrink-0 font-semibold text-[#1C1917] tabular-nums">
                        {formatINR(item.lineTotal)}
                      </span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-3 space-y-1 border-t border-[#E4E0D8] pt-2.5 text-xs">
                  <div className="flex justify-between text-[#57534E]">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums">{formatINR(selectedOrder.subtotal)}</dd>
                  </div>
                  {selectedOrder.discount > 0 && (
                    <div className="flex justify-between text-[#1B7A43]">
                      <dt>Discount ({selectedOrder.promoCodeApplied})</dt>
                      <dd className="tabular-nums">−{formatINR(selectedOrder.discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-[#57534E]">
                    <dt>Delivery</dt>
                    <dd className="tabular-nums">
                      {selectedOrder.deliveryFee === 0 ? 'Free' : formatINR(selectedOrder.deliveryFee)}
                    </dd>
                  </div>
                  <div className="flex justify-between text-[#57534E]">
                    <dt>Taxes (GST)</dt>
                    <dd className="tabular-nums">{formatINR(selectedOrder.tax)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#E4E0D8] pt-2 text-sm font-bold text-[#1C1917]">
                    <dt>Total Amount</dt>
                    <dd className="tabular-nums">{formatINR(selectedOrder.total)}</dd>
                  </div>
                </dl>
              </div>

              {/* Payment Details */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-4">
                <div className="flex items-center justify-between gap-2 border-b border-[#E4E0D8] pb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#4A1F24]">
                    <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Payment Details</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      selectedOrder.payment.status === 'verified'
                        ? 'bg-[#1B7A43]/12 text-[#1B7A43]'
                        : 'bg-[#8F6A34]/15 text-[#6B4E2E]'
                    }`}
                  >
                    {selectedOrder.payment.status === 'verified' ? 'Paid / Verified' : 'Pay on Delivery'}
                  </span>
                </div>

                <dl className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#57534E]">Method</dt>
                    <dd className="font-semibold text-[#1C1917]">
                      {PAYMENT_LABELS[selectedOrder.payment.method] || selectedOrder.payment.method}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#57534E]">Detail</dt>
                    <dd className="text-right font-medium text-[#1C1917]">
                      {selectedOrder.payment.detail}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#57534E]">Reference</dt>
                    <dd className="font-mono text-[#1C1917]">{selectedOrder.payment.reference}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#57534E]">Placed At</dt>
                    <dd className="text-[#1C1917] tabular-nums">
                      {formatDateTime(selectedOrder.createdAt)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Customer & Full Delivery Address */}
              <div className="rounded-xl border border-[#E4E0D8] bg-white p-4">
                <div className="flex items-center gap-2 border-b border-[#E4E0D8] pb-2.5 text-xs font-semibold text-[#4A1F24]">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Customer &amp; Delivery Address</span>
                </div>

                <div className="mt-3 space-y-1.5 text-xs">
                  <p className="text-sm font-semibold text-[#1C1917]">{selectedOrder.customerName}</p>
                  <p className="flex items-center gap-1.5 font-medium text-[#1C1917] tabular-nums">
                    <Phone className="h-3.5 w-3.5 text-[#4A1F24]" aria-hidden="true" />
                    <a href={`tel:${selectedOrder.phone}`} className="underline underline-offset-2">
                      {selectedOrder.phone}
                    </a>
                  </p>
                  {selectedOrder.email && (
                    <p className="text-[#57534E]">{selectedOrder.email}</p>
                  )}
                  <p className="pt-1 leading-relaxed text-[#1C1917]">
                    {selectedOrder.address}
                    {selectedOrder.landmark ? `, ${selectedOrder.landmark}` : ''}
                    <br />
                    {selectedOrder.city} — <span className="font-semibold tabular-nums">{selectedOrder.pincode}</span>
                  </p>
                  <p className="pt-1 text-[#57534E]">
                    <span className="font-medium text-[#1C1917]">Slot:</span> {selectedOrder.deliverySlot}
                  </p>
                  {selectedOrder.deliveryNote && (
                    <p className="rounded-lg bg-[#FAF9F6] px-2.5 py-1.5 text-[#57534E]">
                      <span className="font-medium text-[#1C1917]">Note:</span> {selectedOrder.deliveryNote}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={() => downloadOrderPdf(selectedOrder)}
                  className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#4A1F24] bg-white px-4 text-xs font-semibold text-[#4A1F24] hover:bg-[#F7EFE2]"
                >
                  <FileDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Download Order PDF</span>
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519]"
                  >
                    Open Order Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenTrack(selectedOrder.orderId);
                    }}
                    className="flex min-h-[42px] flex-1 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#F3F1EC]"
                  >
                    Track Live Status
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
