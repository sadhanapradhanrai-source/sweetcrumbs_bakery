import { Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatINR, type Product } from '../../shared/catalog';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAdd: (args: {
    product: Product;
    variantId: string;
    quantity: number;
    isEggless: boolean;
    cakeMessage: string;
  }) => void;
  onOrderNow?: (args: {
    product: Product;
    variantId: string;
    quantity: number;
    isEggless: boolean;
    cakeMessage: string;
  }) => void;
}

export function ProductDetailModal({ product, onClose, onAdd, onOrderNow }: ProductDetailModalProps) {
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cakeMessage, setCakeMessage] = useState('');

  useEffect(() => {
    if (!product) return;
    setVariantId(product.variants[0]?.id ?? '');
    setQuantity(1);
    setCakeMessage('');
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const selectedVariant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const subtotal = selectedVariant.price * quantity;
  const hasStockLimit =
    typeof product.stockQuantity === 'number' && Number.isFinite(product.stockQuantity);
  const isOutOfStock = hasStockLimit && (product.stockQuantity as number) <= 0;
  const maxOrderQty = hasStockLimit
    ? Math.max(1, Math.min(20, product.stockQuantity as number))
    : 20;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isOutOfStock) return;
    onAdd({
      product,
      variantId: selectedVariant.id,
      quantity,
      isEggless: true,
      cakeMessage: cakeMessage.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#E4E0D8] bg-[#FAF9F6]/95 text-[#1C1917] hover:bg-[#F3F1EC]"
          aria-label="Close product details"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid grid-cols-1 items-stretch md:grid-cols-2">
          <div className="bg-[#F3F1EC]">
            {product.imageUrl ? (
              <img
                src={product.imageUrl}
                alt={product.name}
                referrerPolicy="no-referrer"
                className="aspect-[4/3] w-full object-cover md:aspect-auto md:h-full"
              />
            ) : (
              <div className="flex h-full min-h-[260px] flex-col justify-between p-8">
                <span className="text-xs font-medium tracking-wide text-[#57534E]">
                  {product.category.charAt(0).toUpperCase() + product.category.slice(1)} · Small-Batch Bake
                </span>
                <div>
                  <p className="font-display text-3xl font-medium text-[#1C1917]">{product.name}</p>
                  <p className="mt-3 text-sm leading-relaxed text-[#57534E]">{product.shortDescription}</p>
                </div>
                <p className="text-xs text-[#57534E]">{product.noteLine}</p>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col justify-between p-6 sm:p-7">
            <div>
              <p className="text-xs font-medium text-[#57534E]">
                {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
                <span className="mx-2" aria-hidden="true">·</span>
                {product.noteLine}
              </p>
              <h2 id="pdp-title" className="mt-2 font-display text-2xl font-medium leading-tight text-[#1C1917]">
                {product.name}
              </h2>
              <p className="mt-2 text-lg font-semibold text-[#4A1F24] tabular-nums">
                {formatINR(selectedVariant.price)}
              </p>
              {hasStockLimit && (
                <p
                  className={`mt-1 text-xs font-semibold tabular-nums ${
                    isOutOfStock ? 'text-[#9B1C1C]' : 'text-[#2F5233]'
                  }`}
                >
                  {isOutOfStock
                    ? 'Currently Out of Stock'
                    : `${product.stockQuantity} available in stock`}
                </p>
              )}
              <p className="mt-3 text-sm leading-relaxed text-[#57534E]">{product.description}</p>

              <div className="mt-5 border-t border-[#E4E0D8] pt-4">
                <label className="block text-xs font-semibold text-[#1C1917]">Select Size / Pack</label>
                <div className="mt-2 flex flex-col gap-2">
                  {product.variants.map((variant) => {
                    const active = variant.id === selectedVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        onClick={() => setVariantId(variant.id)}
                        className={`flex min-h-[42px] cursor-pointer items-center justify-between rounded-lg border px-3.5 py-2 text-sm transition-colors ${
                          active
                            ? 'border-[#4A1F24] bg-[#4A1F24]/5 font-medium text-[#1C1917]'
                            : 'border-[#E4E0D8] bg-white text-[#57534E] hover:border-[#1C1917]/30'
                        }`}
                      >
                        <span>{variant.label}</span>
                        <span className="tabular-nums font-medium text-[#1C1917]">{formatINR(variant.price)}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-[#2F5233]/8 px-3.5 py-2.5 text-xs leading-relaxed text-[#1C1917]">
                <p className="font-semibold text-[#2F5233]">
                  100% Pure Veg · Freshly Made After Order
                </p>
                <p className="mt-0.5 text-[#57534E]">
                  No pre-made stock. Prepared hygienically only after your order is confirmed and sealed fresh for delivery.
                </p>
              </div>

              {product.allowCakeMessage && (
                <div className="mt-4">
                  <label htmlFor="cake-message" className="block text-xs font-semibold text-[#1C1917]">
                    Message on Cake (Optional)
                  </label>
                  <input
                    id="cake-message"
                    type="text"
                    maxLength={60}
                    value={cakeMessage}
                    onChange={(e) => setCakeMessage(e.target.value)}
                    placeholder="e.g., Happy Anniversary Didi"
                    className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E]"
                  />
                </div>
              )}

              <div className="mt-4 space-y-1 text-xs text-[#57534E]">
                <p>
                  <span className="font-medium text-[#1C1917]">Key ingredients:</span> {product.ingredients}
                </p>
                <p>
                  <span className="font-medium text-[#1C1917]">Freshness:</span> {product.shelfLife}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-2.5 border-t border-[#E4E0D8] pt-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex items-center rounded-lg border border-[#E4E0D8] bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="inline-flex h-11 w-10 cursor-pointer items-center justify-center text-[#1C1917] hover:bg-[#F3F1EC]"
                    aria-label="Decrease quantity"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm font-medium tabular-nums">{quantity}</span>
                  <button
                    type="button"
                    disabled={isOutOfStock || quantity >= maxOrderQty}
                    onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                    className="inline-flex h-11 w-10 cursor-pointer items-center justify-center text-[#1C1917] hover:bg-[#F3F1EC] disabled:opacity-40"
                    aria-label="Increase quantity"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isOutOfStock}
                  className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-lg border border-[#1C1917] bg-white px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3F1EC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="tabular-nums">
                    {isOutOfStock ? 'Out of Stock' : `Add to Bag · ${formatINR(subtotal)}`}
                  </span>
                </button>
              </div>

              {onOrderNow && (
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    if (isOutOfStock) return;
                    onOrderNow({
                      product,
                      variantId: selectedVariant.id,
                      quantity,
                      isEggless: true,
                      cakeMessage: cakeMessage.trim(),
                    });
                    onClose();
                  }}
                  className="flex min-h-[46px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 py-2.5 text-sm font-medium text-[#FAF9F6] transition-colors hover:bg-[#361519] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="tabular-nums">
                    {isOutOfStock ? 'Currently Unavailable' : `Order Now · ${formatINR(subtotal)}`}
                  </span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
