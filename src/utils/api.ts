import type {
  AdminOrderRecord,
  CartItemInput,
  NoticeSpeed,
  OrderNotificationSummary,
  OrderQuote,
  OrderStatus,
  PaymentMethod,
  PaymentSettings,
  Product,
  ProductCategory,
  PublicTrackedOrder,
  SiteNotice,
} from '../../shared/catalog';

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'Something went wrong. Please try again.';
    throw new Error(message);
  }
  return data as T;
}

export interface ProductsResponse {
  products: Product[];
  freeDeliveryThreshold: number;
  standardDeliveryFee: number;
  gstRate: number;
}

export async function fetchProducts(): Promise<ProductsResponse> {
  const res = await fetch('/api/products', { cache: 'no-store' });
  return readJson<ProductsResponse>(res);
}

export interface AdminProductPayload {
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;
  ingredients: string;
  shelfLife: string;
  noteLine: string;
  featured: boolean;
  isLive?: boolean;
  stockQuantity?: number | null;
  allowCakeMessage: boolean;
  imageUrl?: string | null;
  variants: { id?: string; label: string; price: number }[];
}

export async function fetchAdminProducts(token: string): Promise<{ products: Product[] }> {
  const res = await fetch('/api/admin/products', {
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return readJson<{ products: Product[] }>(res);
}

export async function toggleAdminProductLive(
  token: string,
  productId: string,
  isLive: boolean
): Promise<{ product: Product; products: Product[] }> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}/live`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ isLive }),
  });
  return readJson<{ product: Product; products: Product[] }>(res);
}

export async function createAdminProduct(
  token: string,
  payload: AdminProductPayload
): Promise<{ product: Product; products: Product[] }> {
  const res = await fetch('/api/admin/products', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return readJson<{ product: Product; products: Product[] }>(res);
}

export async function updateAdminProduct(
  token: string,
  productId: string,
  payload: AdminProductPayload
): Promise<{ product: Product; products: Product[] }> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return readJson<{ product: Product; products: Product[] }>(res);
}

export async function deleteAdminProduct(
  token: string,
  productId: string
): Promise<{ ok: boolean; products: Product[] }> {
  const res = await fetch(`/api/admin/products/${encodeURIComponent(productId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return readJson<{ ok: boolean; products: Product[] }>(res);
}

export async function fetchOrderQuote(items: CartItemInput[], promoCode?: string): Promise<OrderQuote> {
  const res = await fetch('/api/orders/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, promoCode }),
  });
  return readJson<OrderQuote>(res);
}

export interface PlaceOrderPayload {
  items: CartItemInput[];
  promoCode?: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    address: string;
    landmark?: string;
    city: string;
    pincode: string;
    deliverySlot: string;
    deliveryNote?: string;
  };
  payment: {
    method: PaymentMethod;
    upiId?: string;
    cardBrand?: string;
    cardLast4?: string;
    bankName?: string;
  };
}

export async function placeOrder(payload: PlaceOrderPayload): Promise<PublicTrackedOrder> {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return readJson<PublicTrackedOrder>(res);
}

export async function trackOrderById(orderId: string): Promise<PublicTrackedOrder> {
  const res = await fetch(`/api/orders/track/${encodeURIComponent(orderId.trim().toUpperCase())}`);
  return readJson<PublicTrackedOrder>(res);
}

export interface AdminStatusResponse {
  configured: boolean;
  envManaged: boolean;
}

export async function fetchAdminStatus(): Promise<AdminStatusResponse> {
  const res = await fetch('/api/admin/status', { cache: 'no-store' });
  return readJson<AdminStatusResponse>(res);
}

export async function claimAdminCredentials(username: string, password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/claim', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return readJson<{ token: string }>(res);
}

export async function loginAdmin(username: string, password: string): Promise<{ token: string }> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  return readJson<{ token: string }>(res);
}

export async function logoutAdmin(token: string): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

export interface AdminOrdersResponse {
  orders: AdminOrderRecord[];
  summary: {
    totalOrders: number;
    totalRevenue: number;
    activeOrders: number;
    deliveredOrders: number;
  };
}

export async function fetchAdminOrders(token: string): Promise<AdminOrdersResponse> {
  const res = await fetch('/api/admin/orders', {
    cache: 'no-store',
    headers: { Authorization: `Bearer ${token}` },
  });
  return readJson<AdminOrdersResponse>(res);
}

export async function updateOrderStatus(
  token: string,
  orderId: string,
  status: OrderStatus,
  note?: string,
  riderName?: string
): Promise<AdminOrderRecord> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status, note, riderName }),
  });
  return readJson<AdminOrderRecord>(res);
}

export async function deleteAdminOrder(
  token: string,
  orderId: string
): Promise<AdminOrdersResponse & { ok: boolean }> {
  const res = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return readJson<AdminOrdersResponse & { ok: boolean }>(res);
}

export async function fetchPaymentSettings(): Promise<PaymentSettings> {
  const res = await fetch('/api/payment-settings', { cache: 'no-store' });
  return readJson<PaymentSettings>(res);
}

export async function updatePaymentSettings(
  token: string,
  payload: {
    upiId: string;
    merchantName: string;
    qrCodeDataUrl: string | null;
    paymentNote: string;
  }
): Promise<PaymentSettings> {
  const res = await fetch('/api/admin/payment-settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return readJson<PaymentSettings>(res);
}

export async function fetchNotice(): Promise<SiteNotice> {
  const res = await fetch('/api/notice', { cache: 'no-store' });
  return readJson<SiteNotice>(res);
}

export async function fetchOrderNotifications(): Promise<{ notifications: OrderNotificationSummary[] }> {
  const res = await fetch('/api/notifications/orders', { cache: 'no-store' });
  return readJson<{ notifications: OrderNotificationSummary[] }>(res);
}

export async function updateAdminNotice(
  token: string,
  payload: {
    text: string;
    isLive: boolean;
    speed: NoticeSpeed;
  }
): Promise<SiteNotice> {
  const res = await fetch('/api/admin/notice', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  return readJson<SiteNotice>(res);
}
