import {
  CheckCircle2,
  EyeOff,
  ImagePlus,
  Pencil,
  Plus,
  Radio,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatINR, type Product, type ProductCategory } from '../../shared/catalog';
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProducts,
  toggleAdminProductLive,
  updateAdminProduct,
} from '../utils/api';

interface AdminProductsTabProps {
  token: string;
  products: Product[];
  onProductsChange: (products: Product[]) => void;
  onAuthExpired: () => void;
}

interface VariantDraft {
  id?: string;
  label: string;
  price: string;
}

const CATEGORY_OPTIONS: { value: ProductCategory; label: string }[] = [
  { value: 'cakes', label: 'Cakes' },
  { value: 'pastries', label: 'Pastries' },
  { value: 'cookies', label: 'Cookies' },
  { value: 'namkeen', label: 'Namkeen' },
];

export function AdminProductsTab({
  token,
  products,
  onProductsChange,
  onAuthExpired,
}: AdminProductsTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const [allProducts, setAllProducts] = useState<Product[]>(products);
  const [loadingList, setLoadingList] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<ProductCategory>('cakes');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [ingredients, setIngredients] = useState('100% pure vegetarian fresh bakery ingredients.');
  const [shelfLife, setShelfLife] = useState('Best enjoyed fresh');
  const [noteLine, setNoteLine] = useState('100% Pure Veg · Fresh after order');
  const [stockQty, setStockQty] = useState('');
  const [featured, setFeatured] = useState(true);
  const [isLive, setIsLive] = useState(true);
  const [allowCakeMessage, setAllowCakeMessage] = useState(true);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [variants, setVariants] = useState<VariantDraft[]>([
    { label: '500 g', price: '' },
  ]);

  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | ProductCategory>('all');
  const [filterLive, setFilterLive] = useState<'all' | 'live' | 'hidden'>('all');

  useEffect(() => {
    let cancelled = false;
    setLoadingList(true);
    fetchAdminProducts(token)
      .then((res) => {
        if (!cancelled && Array.isArray(res.products)) {
          setAllProducts(res.products);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          const msg = err instanceof Error ? err.message : 'Unable to load products.';
          if (/auth|session|expired/i.test(msg)) onAuthExpired();
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingList(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, onAuthExpired]);

  const syncProducts = (nextAll: Product[]) => {
    setAllProducts(nextAll);
    onProductsChange(nextAll.filter((p) => p.isLive !== false));
  };

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('cakes');
    setShortDescription('');
    setDescription('');
    setIngredients('100% pure vegetarian fresh bakery ingredients.');
    setShelfLife('Best enjoyed fresh');
    setNoteLine('100% Pure Veg · Fresh after order');
    setStockQty('');
    setFeatured(true);
    setIsLive(true);
    setAllowCakeMessage(true);
    setImageUrl(null);
    setVariants([{ label: '500 g', price: '' }]);
  };

  const focusNewProductForm = () => {
    resetForm();
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => nameInputRef.current?.focus(), 180);
  };

  const startEdit = (product: Product) => {
    setFeedback(null);
    setEditingId(product.id);
    setName(product.name);
    setCategory(product.category);
    setShortDescription(product.shortDescription);
    setDescription(product.description);
    setIngredients(product.ingredients);
    setShelfLife(product.shelfLife);
    setNoteLine(product.noteLine);
    setStockQty(
      product.stockQuantity !== null && product.stockQuantity !== undefined
        ? String(product.stockQuantity)
        : ''
    );
    setFeatured(product.featured);
    setIsLive(product.isLive !== false);
    setAllowCakeMessage(product.allowCakeMessage);
    setImageUrl(product.imageUrl ?? null);
    setVariants(
      product.variants.map((v) => ({
        id: v.id,
        label: v.label,
        price: String(v.price),
      }))
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFeedback(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      setFeedback({
        type: 'error',
        message: 'Please select a PNG, JPG, or WebP photo for the product.',
      });
      e.target.value = '';
      return;
    }

    if (file.size > 1.4 * 1024 * 1024) {
      setFeedback({
        type: 'error',
        message: 'Product photo must be smaller than 1.4 MB.',
      });
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
      }
    };
    reader.onerror = () => {
      setFeedback({ type: 'error', message: 'Could not read the selected image file.' });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const addVariantRow = () => {
    if (variants.length >= 8) return;
    setVariants((prev) => [...prev, { label: '', price: '' }]);
  };

  const updateVariantRow = (idx: number, field: 'label' | 'price', value: string) => {
    setVariants((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const removeVariantRow = (idx: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Please enter a product name.' });
      return;
    }

    let parsedStockQuantity: number | null = null;
    if (stockQty.trim() !== '') {
      const n = Number(stockQty.trim());
      if (!Number.isInteger(n) || n < 0 || n > 10000) {
        setFeedback({
          type: 'error',
          message: 'Available quantity must be a whole number (0 – 10,000), or leave blank for made-to-order.',
        });
        return;
      }
      parsedStockQuantity = n;
    }

    const cleanVariants: { id?: string; label: string; price: number }[] = [];
    for (let i = 0; i < variants.length; i += 1) {
      const label = variants[i].label.trim();
      const priceNum = Math.round(Number(variants[i].price));
      if (!label) {
        setFeedback({ type: 'error', message: `Please enter a quantity / weight label for option ${i + 1}.` });
        return;
      }
      if (!Number.isFinite(priceNum) || priceNum < 1 || priceNum > 50000) {
        setFeedback({ type: 'error', message: `Please enter a valid price (₹1 – ₹50,000) for "${label}".` });
        return;
      }
      cleanVariants.push({ id: variants[i].id, label, price: priceNum });
    }

    const defaultShort = `Fresh 100% pure veg ${category} prepared after order.`;
    const finalShort = shortDescription.trim() || defaultShort;

    const payload = {
      name: name.trim(),
      category,
      shortDescription: finalShort,
      description: description.trim() || finalShort,
      ingredients: ingredients.trim() || '100% pure vegetarian fresh bakery ingredients.',
      shelfLife: shelfLife.trim() || 'Best enjoyed fresh',
      noteLine: noteLine.trim() || '100% Pure Veg · Fresh after order',
      featured,
      isLive,
      stockQuantity: parsedStockQuantity,
      allowCakeMessage,
      imageUrl,
      variants: cleanVariants,
    };

    setSaving(true);
    try {
      if (editingId) {
        const res = await updateAdminProduct(token, editingId, payload);
        syncProducts(res.products);
        setFeedback({
          type: 'ok',
          message:
            res.product.isLive !== false
              ? `"${res.product.name}" updated & LIVE on the home page.`
              : `"${res.product.name}" saved as hidden (not shown on the home page).`,
        });
        resetForm();
      } else {
        const res = await createAdminProduct(token, payload);
        syncProducts(res.products);
        setFeedback({
          type: 'ok',
          message:
            res.product.isLive !== false
              ? `"${res.product.name}" uploaded & LIVE! Customers can now order it from the home page.`
              : `"${res.product.name}" saved as hidden draft.`,
        });
        resetForm();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save product.';
      if (/auth|session|expired/i.test(msg)) onAuthExpired();
      setFeedback({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleLive = async (product: Product) => {
    const nextLive = product.isLive === false;
    setTogglingId(product.id);
    setFeedback(null);
    try {
      const res = await toggleAdminProductLive(token, product.id, nextLive);
      syncProducts(res.products);
      if (editingId === product.id) {
        setIsLive(nextLive);
      }
      setFeedback({
        type: 'ok',
        message: nextLive
          ? `"${product.name}" is now LIVE on the home page.`
          : `"${product.name}" is now hidden from the home page.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to update live status.';
      if (/auth|session|expired/i.test(msg)) onAuthExpired();
      setFeedback({ type: 'error', message: msg });
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (productId: string, productName: string) => {
    setDeletingId(productId);
    setFeedback(null);
    try {
      const res = await deleteAdminProduct(token, productId);
      syncProducts(res.products);
      if (editingId === productId) resetForm();
      setConfirmDeleteId(null);
      setFeedback({
        type: 'ok',
        message: `"${productName}" deleted from the store catalog.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to delete product.';
      if (/auth|session|expired/i.test(msg)) onAuthExpired();
      setFeedback({ type: 'error', message: msg });
    } finally {
      setDeletingId(null);
    }
  };

  const liveCount = allProducts.filter((p) => p.isLive !== false).length;
  const hiddenCount = allProducts.length - liveCount;

  const visibleProducts = allProducts.filter((p) => {
    const catOk = filterCat === 'all' || p.category === filterCat;
    const isProdLive = p.isLive !== false;
    const liveOk =
      filterLive === 'all' || (filterLive === 'live' ? isProdLive : !isProdLive);
    return catOk && liveOk;
  });

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Upload / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-[#E4E0D8] bg-white p-6 sm:p-7 lg:col-span-5"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#E4E0D8] pb-4">
          <div>
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              {editingId ? 'Edit Product' : 'Add New Product'}
            </h2>
            <p className="mt-1 text-xs text-[#57534E]">
              Enter name, quantity / weight, price, stock &amp; photo. Make it live on the home page anytime.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFeedback(null);
              }}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
              aria-label="Cancel editing"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Product Image */}
        <div>
          <span className="block text-xs font-medium text-[#57534E]">Product Photo (PNG / JPG / WebP)</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageFile}
            className="hidden"
          />
          <div className="mt-2 flex items-center gap-4">
            <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#FAF9F6]">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Product preview"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#A8A29E]">
                  <ImagePlus className="h-6 w-6" aria-hidden="true" />
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#1C1917] bg-white px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
              >
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{imageUrl ? 'Change Photo' : 'Upload Photo'}</span>
              </button>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 text-xs font-medium text-[#9B1C1C] hover:bg-[#9B1C1C]/5"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-[#78716C]">Max 1.4 MB. Square or 4:3 photo looks best.</p>
        </div>

        {/* Name, Category & Stock Quantity */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="prod-name" className="block text-xs font-medium text-[#57534E]">
              Product Name *
            </label>
            <input
              ref={nameInputRef}
              id="prod-name"
              type="text"
              required
              maxLength={90}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Fresh Mango Cream Cake"
              className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
            />
          </div>
          <div>
            <label htmlFor="prod-cat" className="block text-xs font-medium text-[#57534E]">
              Category *
            </label>
            <select
              id="prod-cat"
              value={category}
              onChange={(e) => {
                const next = e.target.value as ProductCategory;
                setCategory(next);
                if (next !== 'cakes' && !editingId) setAllowCakeMessage(false);
                if (next === 'cakes' && !editingId) setAllowCakeMessage(true);
              }}
              className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917]"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prod-stock" className="block text-xs font-medium text-[#57534E]">
              Available Stock Qty
            </label>
            <input
              id="prod-stock"
              type="number"
              min={0}
              max={10000}
              step={1}
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              placeholder="Unlimited (or e.g. 10)"
              className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-[#1C1917] tabular-nums"
            />
          </div>
        </div>

        {/* Short Description */}
        <div>
          <label htmlFor="prod-short-desc" className="block text-xs font-medium text-[#57534E]">
            Short Description (optional)
          </label>
          <textarea
            id="prod-short-desc"
            rows={2}
            maxLength={200}
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
            placeholder="Soft eggless sponge layered with fresh cream and ripe mango pulp."
            className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2 text-sm text-[#1C1917]"
          />
        </div>

        {/* Quantity / Weight & Prices */}
        <div className="rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1C1917]">Quantity / Weight &amp; Price (₹) *</span>
            {variants.length < 8 && (
              <button
                type="button"
                onClick={addVariantRow}
                className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#4A1F24] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add Option</span>
              </button>
            )}
          </div>

          <div className="mt-3 space-y-2">
            {variants.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={row.label}
                  onChange={(e) => updateVariantRow(idx, 'label', e.target.value)}
                  placeholder="e.g., 500 g, 1 kg, Pack of 6"
                  aria-label={`Quantity or weight label ${idx + 1}`}
                  className="min-w-0 flex-1 rounded-lg border border-[#E4E0D8] bg-white px-3 py-2 text-xs text-[#1C1917]"
                />
                <div className="relative w-28 shrink-0">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#57534E]">
                    ₹
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50000}
                    step={1}
                    value={row.price}
                    onChange={(e) => updateVariantRow(idx, 'price', e.target.value)}
                    placeholder="Price"
                    aria-label={`Price in INR for option ${idx + 1}`}
                    className="w-full rounded-lg border border-[#E4E0D8] bg-white py-2 pl-6 pr-2.5 text-xs font-medium text-[#1C1917] tabular-nums"
                  />
                </div>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariantRow(idx)}
                    className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#78716C] hover:bg-[#9B1C1C]/10 hover:text-[#9B1C1C]"
                    aria-label="Remove size option"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Full details */}
        <details className="rounded-lg border border-[#E4E0D8] px-3.5 py-2.5 text-xs">
          <summary className="cursor-pointer font-medium text-[#1C1917]">
            Extra details (optional)
          </summary>
          <div className="mt-3 space-y-3">
            <div>
              <label htmlFor="prod-desc" className="block text-[11px] font-medium text-[#57534E]">
                Full Description
              </label>
              <textarea
                id="prod-desc"
                rows={2}
                maxLength={600}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Shown when customer opens product options."
                className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917]"
              />
            </div>
            <div>
              <label htmlFor="prod-ingredients" className="block text-[11px] font-medium text-[#57534E]">
                Ingredients
              </label>
              <input
                id="prod-ingredients"
                type="text"
                maxLength={300}
                value={ingredients}
                onChange={(e) => setIngredients(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917]"
              />
            </div>
            <div>
              <label htmlFor="prod-shelf" className="block text-[11px] font-medium text-[#57534E]">
                Shelf Life / Freshness
              </label>
              <input
                id="prod-shelf"
                type="text"
                maxLength={120}
                value={shelfLife}
                onChange={(e) => setShelfLife(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2 text-xs text-[#1C1917]"
              />
            </div>
          </div>
        </details>

        <div className="space-y-2 pt-1 text-xs text-[#1C1917]">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2.5">
            <input
              type="checkbox"
              checked={isLive}
              onChange={(e) => setIsLive(e.target.checked)}
              className="h-4 w-4 accent-[#1B7A43]"
            />
            <span className="font-semibold text-[#1C1917]">
              Live on Home Page (visible for customers to order)
            </span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 accent-[#4A1F24]"
            />
            <span>Show as featured photo card at top of Home Page</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5">
            <input
              type="checkbox"
              checked={allowCakeMessage}
              onChange={(e) => setAllowCakeMessage(e.target.checked)}
              className="h-4 w-4 accent-[#4A1F24]"
            />
            <span>Allow customer to write custom message on cake</span>
          </label>
        </div>

        {feedback && (
          <p
            role="status"
            className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium ${
              feedback.type === 'ok'
                ? 'bg-[#2F5233]/10 text-[#2F5233]'
                : 'bg-[#9B1C1C]/8 text-[#9B1C1C]'
            }`}
          >
            {feedback.type === 'ok' && (
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.message}</span>
          </p>
        )}

        <div className="flex items-center gap-2 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 text-sm font-medium text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
          >
            {saving
              ? 'Saving…'
              : editingId
              ? isLive
                ? 'Update & Make Live'
                : 'Update as Hidden'
              : isLive
              ? 'Upload & Make Live'
              : 'Save as Hidden'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setFeedback(null);
              }}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Right: All Store Products List */}
      <div className="lg:col-span-7">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                All Store Products ({visibleProducts.length})
              </h2>
              <p className="text-xs text-[#57534E]">
                Add new items with quantity &amp; price, edit name/photo, delete, or toggle Live / Hidden.
              </p>
            </div>
            <button
              type="button"
              onClick={focusNewProductForm}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#4A1F24] px-3.5 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add New Product</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] p-1" role="group" aria-label="Filter by live status">
              <button
                type="button"
                onClick={() => setFilterLive('all')}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  filterLive === 'all' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                All ({allProducts.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterLive('live')}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  filterLive === 'live' ? 'bg-white text-[#1B7A43] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Live ({liveCount})
              </button>
              <button
                type="button"
                onClick={() => setFilterLive('hidden')}
                className={`cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                  filterLive === 'hidden' ? 'bg-white text-[#4A1F24] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                Hidden ({hiddenCount})
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 self-start rounded-lg bg-[#F3F1EC] p-1">
            {([{ value: 'all', label: 'All' }, ...CATEGORY_OPTIONS] as const).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setFilterCat(opt.value)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                  filterCat === opt.value
                    ? 'bg-white text-[#1C1917] shadow-sm'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 divide-y divide-[#E4E0D8] overflow-hidden rounded-xl border border-[#E4E0D8] bg-white">
          {loadingList ? (
            <div className="px-6 py-10 text-center text-sm text-[#57534E]">
              Loading products…
            </div>
          ) : visibleProducts.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#57534E]">
              No products match this filter. Use the form on the left to upload a product.
            </div>
          ) : (
            visibleProducts.map((product) => {
              const isConfirming = confirmDeleteId === product.id;
              const isProdLive = product.isLive !== false;
              const isToggling = togglingId === product.id;
              return (
                <div
                  key={product.id}
                  className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${
                    editingId === product.id
                      ? 'bg-[#F7EFE2]/60'
                      : !isProdLive
                      ? 'bg-[#FAF9F6]/80 opacity-85'
                      : ''
                  }`}
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F3F1EC]">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-2 text-center text-[10px] font-medium text-[#78716C]">
                        {product.category.toUpperCase()}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="font-semibold text-sm text-[#1C1917]">{product.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isProdLive
                            ? 'bg-[#1B7A43]/12 text-[#1B7A43]'
                            : 'bg-[#E4E0D8]/70 text-[#57534E]'
                        }`}
                      >
                        {isProdLive ? (
                          <>
                            <Radio className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Live</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>Hidden</span>
                          </>
                        )}
                      </span>
                      <span className="text-[11px] text-[#57534E]">
                        {product.category.charAt(0).toUpperCase() + product.category.slice(1)}
                      </span>
                      {product.featured && (
                        <span className="text-[11px] font-medium text-[#4A1F24]">· Featured</span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[#57534E] tabular-nums">
                      {product.variants.map((v) => `${v.label}: ${formatINR(v.price)}`).join(' · ')}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] font-medium tabular-nums ${
                        product.stockQuantity === 0
                          ? 'text-[#9B1C1C]'
                          : typeof product.stockQuantity === 'number'
                          ? 'text-[#4A1F24]'
                          : 'text-[#57534E]'
                      }`}
                    >
                      {product.stockQuantity === 0
                        ? 'Stock: Out of stock (0 left)'
                        : typeof product.stockQuantity === 'number'
                        ? `Stock Qty: ${product.stockQuantity} available`
                        : 'Stock: Made to order (Unlimited)'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === product.id}
                          onClick={() => handleDelete(product.id, product.name)}
                          className="min-h-[34px] cursor-pointer rounded-lg bg-[#9B1C1C] px-3 text-xs font-medium text-white hover:bg-[#7F1D1D] disabled:opacity-50"
                        >
                          {deletingId === product.id ? 'Deleting…' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[34px] cursor-pointer rounded-lg border border-[#E4E0D8] px-3 text-xs font-medium text-[#57534E] hover:bg-[#F3F1EC]"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => handleToggleLive(product)}
                          className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors disabled:opacity-50 ${
                            isProdLive
                              ? 'border-[#E4E0D8] bg-white text-[#57534E] hover:border-[#4A1F24]/40 hover:text-[#4A1F24]'
                              : 'border-[#1B7A43]/40 bg-[#1B7A43]/10 text-[#1B7A43] hover:bg-[#1B7A43] hover:text-white'
                          }`}
                          aria-label={isProdLive ? `Hide ${product.name} from home page` : `Make ${product.name} live on home page`}
                        >
                          {isProdLive ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Hide</span>
                            </>
                          ) : (
                            <>
                              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Go Live</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(product)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-lg border border-[#E4E0D8] bg-white px-3 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(product.id)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white px-2.5 text-[#78716C] hover:border-[#9B1C1C]/40 hover:text-[#9B1C1C]"
                          aria-label={`Delete ${product.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
