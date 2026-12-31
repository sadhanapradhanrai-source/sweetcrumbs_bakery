import { Check, ChefHat, PackageCheck, RefreshCw, Search, ShieldCheck, Truck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  ORDER_STAGES,
  formatINR,
  type OrderStatus,
  type PublicTrackedOrder,
} from '../../shared/catalog';
import { trackOrderById } from '../utils/api';
import { formatDateTime } from '../utils/format';

interface OrderTrackingProps {
  initialOrderId: string;
  recentOrderIds: string[];
  onBackToMenu: () => void;
}

const STAGE_ICONS: Record<OrderStatus, typeof Check> = {
  confirmed: ShieldCheck,
  baking: ChefHat,
  packed: PackageCheck,
  out_for_delivery: Truck,
  delivered: Check,
};

export function OrderTracking({ initialOrderId, recentOrderIds, onBackToMenu }: OrderTrackingProps) {
  const [queryId, setQueryId] = useState(initialOrderId || 'SCS-2026-1001');
  const [order, setOrder] = useState<PublicTrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const performLookup = useCallback(async (id: string) => {
    const clean = id.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const result = await trackOrderById(clean);
      setOrder(result);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Unable to find that order.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const target = initialOrderId || recentOrderIds[0] || 'SCS-2026-1001';
    setQueryId(target);
    performLookup(target);
  }, [initialOrderId, recentOrderIds, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLookup(queryId);
  };

  const activeIndex = order
    ? ORDER_STAGES.findIndex((s) => s.status === order.status)
    : -1;

  const quickIds = Array.from(new Set([...recentOrderIds, 'SCS-2026-1001', 'SCS-2026-1002'])).slice(0, 5);

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4E0D8] pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#57534E]">Live Delivery Updates</p>
          <h1 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#1C1917] sm:text-4xl">
            Track Your Order
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#57534E]">
            Enter your Order Tracking ID to view real-time kitchen preparation, packing, and delivery progress.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToMenu}
          className="cursor-pointer self-start text-sm font-medium text-[#4A1F24] underline underline-offset-4 hover:text-[#361519] md:self-auto"
        >
          Back to Bakery Menu
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={queryId}
            onChange={(e) => setQueryId(e.target.value.toUpperCase())}
            placeholder="Enter Order ID (e.g., SCS-2026-1001)"
            aria-label="Order Tracking ID"
            className="min-h-[46px] w-full rounded-lg border border-[#E4E0D8] bg-white pl-10 pr-4 font-mono text-sm uppercase tracking-wide text-[#1C1917] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#A8A29E]"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="min-h-[46px] cursor-pointer rounded-lg bg-[#4A1F24] px-6 text-sm font-medium text-[#FAF9F6] whitespace-nowrap shrink-0 hover:bg-[#361519] disabled:opacity-60"
        >
          {loading ? 'Checking…' : 'Track Order'}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#57534E]">
        <span>Quick lookup:</span>
        {quickIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setQueryId(id);
              performLookup(id);
            }}
            className="cursor-pointer font-mono text-[#1C1917] underline decoration-[#E4E0D8] underline-offset-4 hover:decoration-[#4A1F24]"
          >
            {id}
          </button>
        ))}
      </div>

      {error && (
        <div
          role="alert"
          className="mt-8 rounded-xl border border-[#9B1C1C]/20 bg-[#9B1C1C]/5 p-5 text-sm text-[#9B1C1C]"
        >
          {error}
        </div>
      )}

      {order && (
        <div className="mt-8 space-y-8">
          <div className="rounded-xl border border-[#E4E0D8] bg-white p-6 sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E0D8] pb-6">
              <div>
                <p className="font-mono text-sm font-medium text-[#4A1F24]">{order.orderId}</p>
                <h2 className="mt-1 font-display text-2xl font-medium text-[#1C1917]">
                  {ORDER_STAGES[activeIndex]?.label ?? 'Order Confirmed'}
                </h2>
                <p className="mt-1 text-sm text-[#57534E]">
                  For {order.customerFirstName} ({order.maskedPhone}) · {order.city} {order.pincode}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xs text-[#57534E]">Estimated Delivery</p>
                  <p className="mt-0.5 text-sm font-semibold text-[#1C1917]">{order.estimatedDelivery}</p>
                </div>
                <button
                  type="button"
                  onClick={() => performLookup(order.orderId)}
                  disabled={loading}
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] text-[#1C1917] hover:bg-[#F3F1EC]"
                  aria-label="Refresh order status"
                  title="Refresh status"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* 5-stage progress stepper */}
            <ol className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-5 md:gap-3">
              {ORDER_STAGES.map((stage, idx) => {
                const done = idx <= activeIndex;
                const current = idx === activeIndex;
                const event = [...order.history].reverse().find((h) => h.status === stage.status);
                const Icon = STAGE_ICONS[stage.status];
                return (
                  <li key={stage.status} className="relative flex gap-3.5 md:flex-col md:items-start">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm transition-colors ${
                        current
                          ? 'border-[#4A1F24] bg-[#4A1F24] text-[#FAF9F6]'
                          : done
                          ? 'border-[#4A1F24] bg-[#4A1F24]/10 text-[#4A1F24]'
                          : 'border-[#E4E0D8] bg-[#FAF9F6] text-[#A8A29E]'
                      }`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold ${
                          done ? 'text-[#1C1917]' : 'text-[#78716C]'
                        }`}
                      >
                        {stage.shortLabel}
                      </p>
                      <p className="mt-0.5 text-xs text-[#57534E]">
                        {event ? formatDateTime(event.timestamp) : current ? 'In progress' : 'Pending'}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            {order.riderName && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E0D8] pt-5 text-sm">
                <div>
                  <span className="text-[#57534E]">Delivery Partner: </span>
                  <span className="font-semibold text-[#1C1917]">{order.riderName}</span>
                  {order.riderPhoneMasked && (
                    <span className="ml-2 font-mono text-xs text-[#57534E]">{order.riderPhoneMasked}</span>
                  )}
                </div>
                <span className="text-xs text-[#57534E]">Insulated cake & pastry carrier</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-6 lg:col-span-7">
              <h3 className="font-display text-lg font-medium text-[#1C1917]">Activity Timeline</h3>
              <ul className="mt-4 divide-y divide-[#E4E0D8]">
                {[...order.history].reverse().map((event, idx) => (
                  <li key={`${event.status}-${idx}`} className="py-3.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#1C1917]">{event.label}</p>
                      <p className="text-xs text-[#57534E] tabular-nums">
                        {formatDateTime(event.timestamp)}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-[#57534E]">{event.note}</p>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-[#E4E0D8] bg-white p-6 lg:col-span-5">
              <h3 className="font-display text-lg font-medium text-[#1C1917]">Order Receipt</h3>
              <ul className="mt-4 divide-y divide-[#E4E0D8] text-sm">
                {order.items.map((item, idx) => (
                  <li key={`${item.productId}-${idx}`} className="flex justify-between gap-3 py-2.5">
                    <div>
                      <p className="font-medium text-[#1C1917]">
                        {item.quantity} × {item.productName}
                      </p>
                      <p className="text-xs text-[#57534E]">
                        {item.variantLabel} · <span className="text-[#2F5233]">100% Pure Veg</span>
                      </p>
                    </div>
                    <span className="shrink-0 tabular-nums text-[#1C1917]">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-1.5 border-t border-[#E4E0D8] pt-4 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums text-[#1C1917]">{formatINR(order.subtotal)}</dd>
                </div>
                {order.discount > 0 && (
                  <div className="flex justify-between text-[#2F5233]">
                    <dt>Discount ({order.promoCodeApplied})</dt>
                    <dd className="tabular-nums">−{formatINR(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-[#57534E]">
                  <dt>Delivery</dt>
                  <dd className="tabular-nums text-[#1C1917]">
                    {order.deliveryFee === 0 ? 'Free' : formatINR(order.deliveryFee)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <dt>GST (5%)</dt>
                  <dd className="tabular-nums text-[#1C1917]">{formatINR(order.tax)}</dd>
                </div>
                <div className="flex justify-between border-t border-[#E4E0D8] pt-2.5 font-semibold text-[#1C1917]">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatINR(order.total)}</dd>
                </div>
              </dl>

              <div className="mt-5 border-t border-[#E4E0D8] pt-4 text-xs text-[#57534E]">
                <p className="font-medium text-[#1C1917]">{order.payment.detail}</p>
                <p className="mt-0.5 font-mono">Ref: {order.payment.reference}</p>
                <p className="mt-1">
                  Status: {order.payment.status === 'verified' ? 'Paid & Verified' : 'Pay on Delivery'}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
