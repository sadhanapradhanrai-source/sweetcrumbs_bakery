import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  FREE_DELIVERY_THRESHOLD,
  GST_RATE,
  STANDARD_DELIVERY_FEE,
  formatINR,
  type Product,
} from '../../shared/catalog';

export interface CartEntry {
  key: string;
  productId: string;
  variantId: string;
  quantity: number;
  isEggless: boolean;
  cakeMessage?: string;
}

interface CartDrawerProps {
  open: boolean;
  items: CartEntry[];
  products: Product[];
  promoCode: string;
  onPromoChange: (code: string) => void;
  promoFeedback: { type: 'ok' | 'error'; message: string } | null;
  onApplyPromo: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemove: (key: string) => void;
  onClose: () => void;
  onCheckout: () => void;
  serverDiscount: number;
}

export function CartDrawer({
  open,
  items,
  products,
  promoCode,
  onPromoChange,
  promoFeedback,
  onApplyPromo,
  onUpdateQty,
  onRemove,
  onClose,
  onCheckout,
  serverDiscount,
}: CartDrawerProps) {
  const [localPromo, setLocalPromo] = useState(promoCode);

  useEffect(() => {
    setLocalPromo(promoCode);
  }, [promoCode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const resolved = items
    .map((entry) => {
      const product = products.find((p) => p.id === entry.productId);
      const variant = product?.variants.find((v) => v.id === entry.variantId);
      if (!product || !variant) return null;
      return {
        entry,
        product,
        variant,
        lineTotal: variant.price * entry.quantity,
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  const subtotal = resolved.reduce((sum, r) => sum + r.lineTotal, 0);
  const discountedSubtotal = Math.max(0, subtotal - serverDiscount);
  const deliveryFee =
    resolved.length === 0 || discountedSubtotal >= FREE_DELIVERY_THRESHOLD
      ? 0
      : STANDARD_DELIVERY_FEE;
  const tax = Math.round(discountedSubtotal * GST_RATE);
  const total = discountedSubtotal + deliveryFee + tax;
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - discountedSubtotal);
  const progressPct = Math.min(100, Math.round((discountedSubtotal / FREE_DELIVERY_THRESHOLD) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1C1917]/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E0D8] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-medium text-[#1C1917]">Your Bag</h2>
            <span className="text-sm text-[#57534E] tabular-nums">
              ({items.reduce((sum, i) => sum + i.quantity, 0)})
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close shopping bag"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {resolved.length > 0 && (
          <div className="border-b border-[#E4E0D8] bg-[#F3F1EC]/70 px-6 py-3">
            <p className="text-xs font-medium text-[#1C1917]">
              {remainingForFree === 0
                ? 'You have unlocked free home delivery.'
                : `Add ${formatINR(remainingForFree)} more for free home delivery.`}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4E0D8]">
              <div
                className="h-full rounded-full bg-[#4A1F24] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${progressPct / 100})` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {resolved.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="h-10 w-10 text-[#A8A29E]" aria-hidden="true" />
              <p className="mt-4 font-display text-xl text-[#1C1917]">Your bag is empty</p>
              <p className="mt-1.5 max-w-xs text-sm text-[#57534E]">
                Add freshly baked cakes, pastries, cookies, or festive namkeen to start your order.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-6 min-h-[42px] cursor-pointer rounded-lg border border-[#1C1917] px-5 py-2 text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E0D8]">
              {resolved.map(({ entry, product, variant, lineTotal }) => (
                <li key={entry.key} className="flex gap-4 py-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F3F1EC]">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center p-2 text-center font-display text-xs leading-tight text-[#57534E]">
                        {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold leading-snug text-[#1C1917]">{product.name}</h3>
                      <button
                        type="button"
                        onClick={() => onRemove(entry.key)}
                        className="cursor-pointer p-1 text-[#78716C] hover:text-[#4A1F24]"
                        aria-label={`Remove ${product.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-[#57534E]">
                      {variant.label}
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="text-[#2F5233]">100% Pure Veg</span>
                    </p>
                    {entry.cakeMessage && (
                      <p className="mt-1 truncate text-xs text-[#4A1F24]">Note: “{entry.cakeMessage}”</p>
                    )}

                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-md border border-[#E4E0D8] bg-white">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, -1)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-[#1C1917] hover:bg-[#F3F1EC]"
                          aria-label={`Decrease quantity of ${product.name}`}
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {entry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(entry.key, 1)}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center text-[#1C1917] hover:bg-[#F3F1EC]"
                          aria-label={`Increase quantity of ${product.name}`}
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-sm font-semibold text-[#1C1917] tabular-nums">
                        {formatINR(lineTotal)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {resolved.length > 0 && (
          <div className="border-t border-[#E4E0D8] bg-white px-6 py-5">
            <div className="flex gap-2">
              <input
                type="text"
                value={localPromo}
                onChange={(e) => {
                  const val = e.target.value.toUpperCase();
                  setLocalPromo(val);
                  onPromoChange(val);
                }}
                placeholder="Promo code (try SWEET10)"
                aria-label="Promo code"
                className="min-w-0 flex-1 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-xs font-mono uppercase tracking-wide text-[#1C1917] placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-[#A8A29E]"
              />
              <button
                type="button"
                onClick={onApplyPromo}
                className="min-h-[38px] cursor-pointer rounded-lg border border-[#1C1917] px-4 text-xs font-medium text-[#1C1917] whitespace-nowrap shrink-0 hover:bg-[#F3F1EC]"
              >
                Apply
              </button>
            </div>
            {promoFeedback && (
              <p
                className={`mt-1.5 text-xs ${
                  promoFeedback.type === 'ok' ? 'text-[#2F5233]' : 'text-[#9B1C1C]'
                }`}
              >
                {promoFeedback.message}
              </p>
            )}

            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#57534E]">
                <dt>Subtotal</dt>
                <dd className="tabular-nums text-[#1C1917]">{formatINR(subtotal)}</dd>
              </div>
              {serverDiscount > 0 && (
                <div className="flex justify-between text-[#2F5233]">
                  <dt>Promo discount</dt>
                  <dd className="tabular-nums">−{formatINR(serverDiscount)}</dd>
                </div>
              )}
              <div className="flex justify-between text-[#57534E]">
                <dt>Home delivery</dt>
                <dd className="tabular-nums text-[#1C1917]">
                  {deliveryFee === 0 ? 'Free' : formatINR(deliveryFee)}
                </dd>
              </div>
              <div className="flex justify-between text-[#57534E]">
                <dt>GST (5%)</dt>
                <dd className="tabular-nums text-[#1C1917]">{formatINR(tax)}</dd>
              </div>
              <div className="flex justify-between border-t border-[#E4E0D8] pt-2.5 text-base font-semibold text-[#1C1917]">
                <dt>Total payable</dt>
                <dd className="tabular-nums">{formatINR(total)}</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={onCheckout}
              className="mt-4 flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 py-3 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#361519]"
            >
              Proceed to Secure Checkout
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
