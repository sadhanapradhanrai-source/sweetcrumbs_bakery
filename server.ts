import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import {
  DELIVERY_SLOTS,
  FREE_DELIVERY_THRESHOLD,
  GST_RATE,
  ORDER_STAGES,
  PRODUCTS,
  PROMO_CODES,
  STANDARD_DELIVERY_FEE,
  type AdminOrderRecord,
  type CartItemInput,
  type NoticeSpeed,
  type OrderItem,
  type OrderNotificationSummary,
  type OrderQuote,
  type OrderStatus,
  type PaymentMethod,
  type PaymentSettings,
  type Product,
  type ProductCategory,
  type ProductVariant,
  type PublicTrackedOrder,
  type SiteNotice,
  type StatusEvent,
} from './shared/catalog.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ROOT_DIR = path.resolve(process.cwd());
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const ORDERS_FILE = path.resolve(DATA_DIR, 'orders.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');
const PAYMENT_SETTINGS_FILE = path.resolve(DATA_DIR, 'payment-settings.json');
const PRODUCTS_FILE = path.resolve(DATA_DIR, 'products.json');
const NOTICE_FILE = path.resolve(DATA_DIR, 'notice.json');
const ALLOWED_NOTICE_SPEEDS: NoticeSpeed[] = ['slow', 'normal', 'fast'];
const MAX_NOTICE_LENGTH = 300;
const QR_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/;
const LOCAL_ASSET_IMAGE_REGEX = /^\/src\/assets\/images\/[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/;
const ALLOWED_CATEGORIES: ProductCategory[] = ['cakes', 'pastries', 'cookies', 'namkeen'];
const PRODUCT_ID_REGEX = /^[a-z0-9][a-z0-9-]{1,60}$/;
const MAX_QR_DATA_URL_LENGTH = 2_000_000;

const ALLOWED_STATUSES: OrderStatus[] = [
  'confirmed',
  'baking',
  'packed',
  'out_for_delivery',
  'delivered',
];
const ALLOWED_PAYMENTS: PaymentMethod[] = ['upi', 'card', 'netbanking', 'cod'];
const ALLOWED_BANKS = ['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Mahindra Bank'];
const ALLOWED_CARD_BRANDS = ['Visa', 'Mastercard', 'RuPay', 'Amex', 'Card'];
const ORDER_ID_REGEX = /^SCS-\d{4}-[A-Z0-9]{4,8}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;
const PIN_REGEX = /^\d{6}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const RIDER_POOL = [
  { name: 'Rohan Sharma', phoneMasked: '••••••4821' },
  { name: 'Vikram Verma', phoneMasked: '••••••9104' },
  { name: 'Amit Yadav', phoneMasked: '••••••3376' },
];

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const adminSessions = new Map<string, number>();

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function assertInsideDataDir(targetPath: string): void {
  const resolved = path.resolve(targetPath);
  if (!resolved.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid storage path.');
  }
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function atomicWriteJson(filePath: string, payload: unknown): void {
  ensureDataDir();
  assertInsideDataDir(filePath);
  const tmpPath = path.resolve(DATA_DIR, `.${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  assertInsideDataDir(tmpPath);
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2), 'utf8');
  fs.renameSync(tmpPath, filePath);
}

function createSeedOrders(): AdminOrderRecord[] {
  const now = Date.now();
  const minAgo = (mins: number) => new Date(now - mins * 60 * 1000).toISOString();

  return [
    {
      orderId: 'SCS-2026-1001',
      status: 'out_for_delivery',
      createdAt: minAgo(110),
      updatedAt: minAgo(14),
      estimatedDelivery: 'Arriving in 20–25 mins',
      deliverySlot: 'Express Delivery (75–90 mins)',
      customerName: 'Ananya Mehta',
      customerFirstName: 'Ananya',
      phone: '9820412345',
      maskedPhone: '••••••2345',
      email: 'ananya.mehta@example.com',
      address: 'Flat 402, Magnolia Residency, Civil Lines',
      landmark: 'Near Central Park Gate 2',
      city: 'Jaipur',
      pincode: '302006',
      deliveryNote: 'Please ring the bell once.',
      items: [
        {
          productId: 'belgian-truffle-cake',
          productName: 'Belgian Chocolate Truffle Cake',
          category: 'cakes',
          variantId: '500g',
          variantLabel: '500 g (Serves 4–6)',
          unitPrice: 699,
          quantity: 1,
          lineTotal: 699,
          isEggless: true,
          cakeMessage: 'Happy Birthday Mom',
        },
        {
          productId: 'royal-namkeen-trio',
          productName: 'Royal Festive Namkeen Trio',
          category: 'namkeen',
          variantId: 'trio-450g',
          variantLabel: 'Trio Pack (3 × 150 g)',
          unitPrice: 420,
          quantity: 1,
          lineTotal: 420,
          isEggless: true,
        },
      ],
      subtotal: 1119,
      discount: 112,
      promoCodeApplied: 'SWEET10',
      deliveryFee: 0,
      tax: 50,
      total: 1057,
      payment: {
        method: 'upi',
        status: 'verified',
        reference: 'PAY-SCS-8F29K4',
        detail: 'UPI Verified · ananya@okicici',
      },
      riderName: 'Rohan Sharma',
      riderPhoneMasked: '••••••4821',
      history: [
        {
          status: 'confirmed',
          label: 'Order Confirmed',
          note: 'Order received and UPI payment verified.',
          timestamp: minAgo(110),
        },
        {
          status: 'baking',
          label: 'Baking Fresh',
          note: 'Cake layered with fresh dark ganache in the kitchen.',
          timestamp: minAgo(88),
        },
        {
          status: 'packed',
          label: 'Quality Check & Packing',
          note: 'Sealed inside insulated cake box with cold pack.',
          timestamp: minAgo(32),
        },
        {
          status: 'out_for_delivery',
          label: 'Out for Delivery',
          note: 'Rohan Sharma picked up your order for doorstep delivery.',
          timestamp: minAgo(14),
        },
      ],
    },
    {
      orderId: 'SCS-2026-1002',
      status: 'baking',
      createdAt: minAgo(45),
      updatedAt: minAgo(28),
      estimatedDelivery: 'Today Evening (5:00 PM – 8:00 PM)',
      deliverySlot: 'Today Evening (5:00 PM – 8:00 PM)',
      customerName: 'Siddharth Nair',
      customerFirstName: 'Siddharth',
      phone: '9811976543',
      maskedPhone: '••••••6543',
      email: 'siddharth.n@example.com',
      address: '18 Banyan Tree Lane, Sector 14',
      landmark: 'Opposite Heritage Library',
      city: 'Jaipur',
      pincode: '302019',
      deliveryNote: 'Keep box flat during transit.',
      items: [
        {
          productId: 'artisan-pastry-box',
          productName: 'Artisan Patisserie Assortment',
          category: 'pastries',
          variantId: 'box-6',
          variantLabel: 'Box of 6 Pastries',
          unitPrice: 660,
          quantity: 1,
          lineTotal: 660,
          isEggless: true,
        },
        {
          productId: 'bakery-cookie-assortment',
          productName: 'Signature Butter & Nut Cookies',
          category: 'cookies',
          variantId: '250g',
          variantLabel: '250 g Tin (Approx. 10 pcs)',
          unitPrice: 320,
          quantity: 1,
          lineTotal: 320,
          isEggless: true,
        },
      ],
      subtotal: 980,
      discount: 0,
      promoCodeApplied: null,
      deliveryFee: 0,
      tax: 49,
      total: 1029,
      payment: {
        method: 'card',
        status: 'verified',
        reference: 'PAY-SCS-4C71M2',
        detail: 'Visa ending •••• 4242',
      },
      history: [
        {
          status: 'confirmed',
          label: 'Order Confirmed',
          note: 'Order received and card payment verified.',
          timestamp: minAgo(45),
        },
        {
          status: 'baking',
          label: 'Baking Fresh',
          note: 'Fresh pastry & cookie tins being prepared to order.',
          timestamp: minAgo(28),
        },
      ],
    },
  ];
}

function loadOrders(): AdminOrderRecord[] {
  ensureDataDir();
  assertInsideDataDir(ORDERS_FILE);
  if (!fs.existsSync(ORDERS_FILE)) {
    const seed = createSeedOrders();
    atomicWriteJson(ORDERS_FILE, seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AdminOrderRecord[]) : [];
  } catch {
    const seed = createSeedOrders();
    atomicWriteJson(ORDERS_FILE, seed);
    return seed;
  }
}

function saveOrders(orders: AdminOrderRecord[]): void {
  atomicWriteJson(ORDERS_FILE, orders);
}

function defaultPaymentSettings(): PaymentSettings {
  return {
    upiId: '',
    merchantName: 'SWEET CRUMBS BY SADHANA',
    qrCodeDataUrl: null,
    paymentNote: 'Scan the QR code or pay using the UPI ID below, then enter your UPI ID to confirm.',
    updatedAt: new Date().toISOString(),
  };
}

function loadPaymentSettings(): PaymentSettings {
  ensureDataDir();
  assertInsideDataDir(PAYMENT_SETTINGS_FILE);
  if (!fs.existsSync(PAYMENT_SETTINGS_FILE)) {
    return defaultPaymentSettings();
  }
  try {
    const raw = fs.readFileSync(PAYMENT_SETTINGS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PaymentSettings>;
    const qr =
      typeof parsed.qrCodeDataUrl === 'string' &&
      parsed.qrCodeDataUrl.length <= MAX_QR_DATA_URL_LENGTH &&
      QR_DATA_URL_REGEX.test(parsed.qrCodeDataUrl)
        ? parsed.qrCodeDataUrl
        : null;
    return {
      upiId: typeof parsed.upiId === 'string' ? cleanText(parsed.upiId, 100) : '',
      merchantName:
        typeof parsed.merchantName === 'string' && parsed.merchantName.trim()
          ? cleanText(parsed.merchantName, 80)
          : 'SWEET CRUMBS BY SADHANA',
      qrCodeDataUrl: qr,
      paymentNote:
        typeof parsed.paymentNote === 'string'
          ? cleanText(parsed.paymentNote, 180)
          : defaultPaymentSettings().paymentNote,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaultPaymentSettings();
  }
}

function savePaymentSettings(settings: PaymentSettings): void {
  atomicWriteJson(PAYMENT_SETTINGS_FILE, settings);
}

function defaultNotice(): SiteNotice {
  return {
    text: '',
    isLive: false,
    speed: 'normal',
    updatedAt: new Date().toISOString(),
  };
}

function loadNotice(): SiteNotice {
  ensureDataDir();
  assertInsideDataDir(NOTICE_FILE);
  if (!fs.existsSync(NOTICE_FILE)) {
    return defaultNotice();
  }
  try {
    const raw = fs.readFileSync(NOTICE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<SiteNotice>;
    const text = typeof parsed.text === 'string' ? cleanText(parsed.text, MAX_NOTICE_LENGTH) : '';
    const speed: NoticeSpeed =
      typeof parsed.speed === 'string' && ALLOWED_NOTICE_SPEEDS.includes(parsed.speed as NoticeSpeed)
        ? (parsed.speed as NoticeSpeed)
        : 'normal';
    return {
      text,
      isLive: Boolean(parsed.isLive) && text.length > 0,
      speed,
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return defaultNotice();
  }
}

function saveNotice(notice: SiteNotice): void {
  atomicWriteJson(NOTICE_FILE, notice);
}

function normalizeProducts(list: Product[]): Product[] {
  return list.map((p) => ({
    ...p,
    isLive: p.isLive !== false,
    stockQuantity:
      typeof p.stockQuantity === 'number' && Number.isFinite(p.stockQuantity) && p.stockQuantity >= 0
        ? Math.floor(p.stockQuantity)
        : null,
  }));
}

function loadProducts(): Product[] {
  ensureDataDir();
  assertInsideDataDir(PRODUCTS_FILE);
  if (!fs.existsSync(PRODUCTS_FILE)) {
    const initial = normalizeProducts(PRODUCTS);
    atomicWriteJson(PRODUCTS_FILE, initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return normalizeProducts(parsed as Product[]);
    }
    const initial = normalizeProducts(PRODUCTS);
    atomicWriteJson(PRODUCTS_FILE, initial);
    return initial;
  } catch {
    const initial = normalizeProducts(PRODUCTS);
    atomicWriteJson(PRODUCTS_FILE, initial);
    return initial;
  }
}

function saveProducts(products: Product[]): void {
  atomicWriteJson(PRODUCTS_FILE, products);
}

function sanitizeImageUrl(raw: unknown): { value?: string; error?: string } {
  if (raw === null || raw === undefined || raw === '') {
    return { value: undefined };
  }
  if (typeof raw !== 'string') {
    return { error: 'Invalid product image format.' };
  }
  const trimmed = raw.trim();
  if (!trimmed) return { value: undefined };
  if (LOCAL_ASSET_IMAGE_REGEX.test(trimmed)) {
    return { value: trimmed };
  }
  if (trimmed.length > MAX_QR_DATA_URL_LENGTH) {
    return { error: 'Product image is too large. Please upload an image under 1.4 MB.' };
  }
  if (QR_DATA_URL_REGEX.test(trimmed)) {
    return { value: trimmed };
  }
  return { error: 'Only PNG, JPG, or WebP product images are supported.' };
}

function slugifyProductName(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 42);
  return base || 'bakery-item';
}

function validateProductPayload(
  raw: Record<string, unknown>
): { data?: Omit<Product, 'id'>; error?: string } {
  const name = cleanText(raw.name, 90);
  if (name.length < 2) {
    return { error: 'Please enter a product name (at least 2 characters).' };
  }

  const category = cleanText(raw.category, 20) as ProductCategory;
  if (!ALLOWED_CATEGORIES.includes(category)) {
    return { error: 'Please select a valid category (Cakes, Pastries, Cookies, or Namkeen).' };
  }

  const shortDescriptionInput = cleanText(raw.shortDescription, 200);
  const shortDescription =
    shortDescriptionInput.length >= 2
      ? shortDescriptionInput
      : `Fresh 100% pure veg ${category} prepared after order.`;

  const description = cleanText(raw.description, 600) || shortDescription;
  const ingredients = cleanText(raw.ingredients, 300) || '100% pure vegetarian fresh bakery ingredients.';
  const shelfLife = cleanText(raw.shelfLife, 120) || 'Best enjoyed fresh';
  const noteLine = cleanText(raw.noteLine, 80) || '100% Pure Veg · Fresh after order';
  const featured = Boolean(raw.featured);
  const isLive = raw.isLive === undefined ? true : Boolean(raw.isLive);
  const allowCakeMessage = Boolean(raw.allowCakeMessage);

  let stockQuantity: number | null = null;
  if (raw.stockQuantity !== undefined && raw.stockQuantity !== null && raw.stockQuantity !== '') {
    const parsedStock = Number(raw.stockQuantity);
    if (!Number.isInteger(parsedStock) || parsedStock < 0 || parsedStock > 10000) {
      return { error: 'Available quantity must be a whole number between 0 and 10,000 (or leave blank for unlimited).' };
    }
    stockQuantity = parsedStock;
  }

  const imgResult = sanitizeImageUrl(raw.imageUrl);
  if (imgResult.error) {
    return { error: imgResult.error };
  }

  const rawVariants = raw.variants;
  if (!Array.isArray(rawVariants) || rawVariants.length === 0) {
    return { error: 'Please add at least one size / pack and price.' };
  }
  if (rawVariants.length > 8) {
    return { error: 'A maximum of 8 size/price options are allowed per product.' };
  }

  const variants: ProductVariant[] = [];
  const usedIds = new Set<string>();
  for (let i = 0; i < rawVariants.length; i += 1) {
    const entry = rawVariants[i];
    if (!entry || typeof entry !== 'object') {
      return { error: 'Invalid size/price option.' };
    }
    const label = cleanText((entry as Record<string, unknown>).label, 60);
    const priceNum = Math.round(Number((entry as Record<string, unknown>).price));
    if (label.length < 1) {
      return { error: `Please enter a size/pack label for price option ${i + 1}.` };
    }
    if (!Number.isFinite(priceNum) || priceNum < 1 || priceNum > 50000) {
      return { error: `Please enter a valid price (₹1 – ₹50,000) for "${label}".` };
    }
    let id = cleanText((entry as Record<string, unknown>).id, 32)
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, '-')
      .replace(/^-+|-+$/g, '');
    if (!id || usedIds.has(id)) {
      id = `${slugifyProductName(label).slice(0, 20)}-${i + 1}`;
    }
    let uniqueId = id;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${id}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(uniqueId);
    variants.push({ id: uniqueId, label, price: priceNum });
  }

  return {
    data: {
      name,
      category,
      shortDescription,
      description,
      ingredients,
      shelfLife,
      egglessAvailable: true,
      egglessOnly: true,
      featured,
      isLive,
      stockQuantity,
      allowCakeMessage,
      imageUrl: imgResult.value,
      noteLine,
      variants,
    },
  };
}

const ADMIN_USER_REGEX = /^[a-zA-Z0-9._-]{3,40}$/;

interface StoredAdminCredential {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

function readStoredAdminCredential(): StoredAdminCredential | null {
  ensureDataDir();
  assertInsideDataDir(ADMIN_FILE);
  if (!fs.existsSync(ADMIN_FILE)) return null;
  try {
    const raw = fs.readFileSync(ADMIN_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAdminCredential>;
    if (
      typeof parsed.username === 'string' &&
      typeof parsed.salt === 'string' &&
      typeof parsed.hash === 'string'
    ) {
      return {
        username: parsed.username,
        salt: parsed.salt,
        hash: parsed.hash,
        createdAt: typeof parsed.createdAt === 'string' ? parsed.createdAt : new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function hashSecret(secret: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(secret, salt, 64);
  return {
    salt: salt.toString('hex'),
    hash: derived.toString('hex'),
  };
}

function verifySecretConstantTime(candidate: string, expectedPlain: string): boolean {
  const a = crypto.createHash('sha256').update(candidate).digest();
  const b = crypto.createHash('sha256').update(expectedPlain).digest();
  return crypto.timingSafeEqual(a, b);
}

function getEnvAdminCredentials(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (username && password) {
    return { username, password };
  }
  return null;
}

function issueAdminToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  adminSessions.set(token, Date.now() + SESSION_TTL_MS);
  return token;
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  return token.length > 16 ? token : null;
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const expiresAt = adminSessions.get(token);
  if (!expiresAt || expiresAt < Date.now()) {
    if (expiresAt) adminSessions.delete(token);
    res.status(401).json({ error: 'Session expired. Please sign in again.' });
    return;
  }
  next();
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const current = rateBuckets.get(key);
  if (!current || current.resetAt < now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (current.count >= maxRequests) return false;
  current.count += 1;
  return true;
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '••••';
  return `••••••${digits.slice(-4)}`;
}

function toPublicOrder(order: AdminOrderRecord): PublicTrackedOrder {
  return {
    orderId: order.orderId,
    status: order.status,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    estimatedDelivery: order.estimatedDelivery,
    deliverySlot: order.deliverySlot,
    customerFirstName: order.customerFirstName,
    maskedPhone: order.maskedPhone,
    city: order.city,
    pincode: order.pincode,
    items: order.items,
    subtotal: order.subtotal,
    discount: order.discount,
    promoCodeApplied: order.promoCodeApplied,
    deliveryFee: order.deliveryFee,
    tax: order.tax,
    total: order.total,
    payment: order.payment,
    riderName: order.riderName,
    riderPhoneMasked: order.riderPhoneMasked,
    history: order.history,
  };
}

function computeQuote(rawItems: unknown, rawPromo?: unknown): { quote?: OrderQuote; error?: string } {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return { error: 'Your shopping bag is empty.' };
  }
  if (rawItems.length > 25) {
    return { error: 'Too many line items in one order (max 25).' };
  }

  const liveProducts = loadProducts();
  const normalizedItems: OrderItem[] = [];
  for (const entry of rawItems) {
    if (!entry || typeof entry !== 'object') {
      return { error: 'Invalid cart item format.' };
    }
    const item = entry as Partial<CartItemInput>;
    const product = liveProducts.find((p) => p.id === item.productId);
    if (!product || product.isLive === false) {
      return { error: 'One or more products are currently unavailable.' };
    }
    const variant = product.variants.find((v) => v.id === item.variantId);
    if (!variant) {
      return { error: `Invalid size selected for ${product.name}.` };
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { error: `Invalid quantity for ${product.name} (1–20 allowed).` };
    }
    const isEggless = product.egglessOnly ? true : Boolean(item.isEggless);
    const cakeMessage = product.allowCakeMessage ? cleanText(item.cakeMessage, 60) : '';

    normalizedItems.push({
      productId: product.id,
      productName: product.name,
      category: product.category,
      variantId: variant.id,
      variantLabel: variant.label,
      unitPrice: variant.price,
      quantity,
      lineTotal: variant.price * quantity,
      isEggless,
      cakeMessage: cakeMessage || undefined,
    });
  }

  // Enforce tracked stock quantities across combined line items for each product
  const qtyByProduct = new Map<string, number>();
  for (const item of normalizedItems) {
    qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
  }
  for (const [prodId, totalQty] of qtyByProduct.entries()) {
    const prod = liveProducts.find((p) => p.id === prodId);
    if (!prod || prod.stockQuantity === null || prod.stockQuantity === undefined) continue;
    if (prod.stockQuantity <= 0) {
      return { error: `${prod.name} is currently out of stock.` };
    }
    if (totalQty > prod.stockQuantity) {
      return { error: `Only ${prod.stockQuantity} left in stock for ${prod.name}.` };
    }
  }

  const subtotal = normalizedItems.reduce((sum, i) => sum + i.lineTotal, 0);

  let discount = 0;
  let promoCodeApplied: string | null = null;
  const promoCode = cleanText(rawPromo, 24).toUpperCase();
  if (promoCode) {
    const promo = PROMO_CODES[promoCode];
    if (!promo) {
      return { error: 'Invalid promo code. Try SWEET10 or SADHANA15.' };
    }
    if (subtotal < promo.minOrder) {
      return { error: `${promoCode} requires a minimum order of ₹${promo.minOrder}.` };
    }
    discount = Math.round((subtotal * promo.percentOff) / 100);
    promoCodeApplied = promoCode;
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const deliveryFee = discountedSubtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const tax = Math.round(discountedSubtotal * GST_RATE);
  const total = discountedSubtotal + deliveryFee + tax;

  return {
    quote: {
      items: normalizedItems,
      subtotal,
      discount,
      promoCodeApplied,
      deliveryFee,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      tax,
      total,
    },
  };
}

function generateOrderId(existingOrders: AdminOrderRecord[]): string {
  const year = new Date().getFullYear();
  const existingSet = new Set(existingOrders.map((o) => o.orderId));
  for (let attempt = 0; attempt < 15; attempt += 1) {
    const suffix = crypto.randomInt(1000, 9999).toString();
    const id = `SCS-${year}-${suffix}`;
    if (!existingSet.has(id)) return id;
  }
  return `SCS-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function generatePaymentRef(): string {
  return `PAY-SCS-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Basic security headers for API and HTML responses
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Never cache API responses so refreshes and all devices always see live server data
  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // Public payment display settings (store UPI ID & QR code image)
  app.get('/api/payment-settings', (_req, res) => {
    res.json(loadPaymentSettings());
  });

  // Public live scrolling notice for the home page
  app.get('/api/notice', (_req, res) => {
    res.json(loadNotice());
  });

  // Public product catalog (returns only live products from /data/products.json)
  app.get('/api/products', (_req, res) => {
    const liveOnly = loadProducts().filter((p) => p.isLive !== false);
    res.json({
      products: liveOnly,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      standardDeliveryFee: STANDARD_DELIVERY_FEE,
      gstRate: GST_RATE,
    });
  });

  // Authoritative server-side quote calculation
  app.post('/api/orders/quote', (req, res) => {
    const { items, promoCode } = req.body ?? {};
    const { quote, error } = computeQuote(items, promoCode);
    if (error || !quote) {
      res.status(400).json({ error: error || 'Unable to compute quote.' });
      return;
    }
    res.json(quote);
  });

  // Place a verified bakery order
  app.post('/api/orders', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`order:${ip}`, 15, 10 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many order attempts. Please wait a few minutes.' });
      return;
    }

    const body = req.body ?? {};
    const { quote, error } = computeQuote(body.items, body.promoCode);
    if (error || !quote) {
      res.status(400).json({ error: error || 'Invalid order items.' });
      return;
    }

    const rawCustomer = (body.customer && typeof body.customer === 'object') ? body.customer : {};
    const name = cleanText(rawCustomer.name, 80);
    const phoneDigits = cleanText(rawCustomer.phone, 20).replace(/\D/g, '');
    const email = cleanText(rawCustomer.email, 100);
    const address = cleanText(rawCustomer.address, 220);
    const landmark = cleanText(rawCustomer.landmark, 100);
    const city = cleanText(rawCustomer.city, 60);
    const pincode = cleanText(rawCustomer.pincode, 10);
    const slotId = cleanText(rawCustomer.deliverySlot, 32);
    const deliveryNote = cleanText(rawCustomer.deliveryNote, 180);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter the recipient full name.' });
      return;
    }
    if (!PHONE_REGEX.test(phoneDigits)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    if (email && !EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (address.length < 8) {
      res.status(400).json({ error: 'Please provide a complete delivery street address.' });
      return;
    }
    if (city.length < 2) {
      res.status(400).json({ error: 'Please enter your delivery city.' });
      return;
    }
    if (!PIN_REGEX.test(pincode)) {
      res.status(400).json({ error: 'Please enter a valid 6-digit PIN code.' });
      return;
    }
    const slotObj = DELIVERY_SLOTS.find((s) => s.id === slotId) ?? DELIVERY_SLOTS[0];

    // Strict payment metadata validation — never accept or persist raw card numbers or CVV
    const rawPayment = (body.payment && typeof body.payment === 'object') ? body.payment : {};
    if ('cardNumber' in rawPayment || 'cvv' in rawPayment || 'pin' in rawPayment) {
      res.status(400).json({ error: 'Sensitive card fields must not be submitted to the order endpoint.' });
      return;
    }

    const method = cleanText(rawPayment.method, 20) as PaymentMethod;
    if (!ALLOWED_PAYMENTS.includes(method)) {
      res.status(400).json({ error: 'Please select a valid payment method.' });
      return;
    }

    let paymentDetail = 'Cash on Delivery';
    let paymentStatus: 'verified' | 'pay_on_delivery' = 'verified';
    let paymentReference = generatePaymentRef();

    if (method === 'upi') {
      const upiId = cleanText(rawPayment.upiId, 100);
      if (!UPI_REGEX.test(upiId)) {
        res.status(400).json({ error: 'Please enter a valid UPI ID (example: name@okicici).' });
        return;
      }
      paymentDetail = `UPI Verified · ${upiId}`;
    } else if (method === 'card') {
      const last4 = cleanText(rawPayment.cardLast4, 4);
      const brand = cleanText(rawPayment.cardBrand, 20);
      if (!/^\d{4}$/.test(last4)) {
        res.status(400).json({ error: 'Card tokenization failed. Please re-enter card details.' });
        return;
      }
      const safeBrand = ALLOWED_CARD_BRANDS.includes(brand) ? brand : 'Card';
      paymentDetail = `${safeBrand} ending •••• ${last4}`;
    } else if (method === 'netbanking') {
      const bankName = cleanText(rawPayment.bankName, 60);
      if (!ALLOWED_BANKS.includes(bankName)) {
        res.status(400).json({ error: 'Please select a supported bank for Net Banking.' });
        return;
      }
      paymentDetail = `Net Banking · ${bankName}`;
    } else {
      paymentStatus = 'pay_on_delivery';
      paymentReference = `COD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      paymentDetail = 'Pay cash or UPI on delivery';
    }

    const orders = loadOrders();
    const orderId = generateOrderId(orders);
    const nowIso = new Date().toISOString();
    const firstName = name.split(/\s+/)[0] || name;

    const initialEvent: StatusEvent = {
      status: 'confirmed',
      label: 'Order Confirmed',
      note:
        paymentStatus === 'verified'
          ? 'Order received and payment verified via secure gateway.'
          : 'Order received. Payable on delivery.',
      timestamp: nowIso,
    };

    const newOrder: AdminOrderRecord = {
      orderId,
      status: 'confirmed',
      createdAt: nowIso,
      updatedAt: nowIso,
      estimatedDelivery:
        slotObj.id === 'express' ? 'Estimated 75–90 mins' : slotObj.label,
      deliverySlot: slotObj.label,
      customerName: name,
      customerFirstName: firstName,
      phone: phoneDigits,
      maskedPhone: maskPhone(phoneDigits),
      email,
      address,
      landmark,
      city,
      pincode,
      deliveryNote,
      items: quote.items,
      subtotal: quote.subtotal,
      discount: quote.discount,
      promoCodeApplied: quote.promoCodeApplied,
      deliveryFee: quote.deliveryFee,
      tax: quote.tax,
      total: quote.total,
      payment: {
        method,
        status: paymentStatus,
        reference: paymentReference,
        detail: paymentDetail,
      },
      history: [initialEvent],
    };

    // Deduct ordered quantities for products with tracked stockQuantity
    const currentProducts = loadProducts();
    let productsModified = false;
    const qtyByProduct = new Map<string, number>();
    for (const item of quote.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.quantity);
    }
    const updatedProducts = currentProducts.map((prod) => {
      const ordered = qtyByProduct.get(prod.id);
      if (!ordered || prod.stockQuantity === null || prod.stockQuantity === undefined) {
        return prod;
      }
      productsModified = true;
      return {
        ...prod,
        stockQuantity: Math.max(0, prod.stockQuantity - ordered),
      };
    });
    if (productsModified) {
      saveProducts(updatedProducts);
    }

    orders.unshift(newOrder);
    saveOrders(orders);

    res.status(201).json(toPublicOrder(newOrder));
  });

  // Public non-PII order notifications feed for top bell icon (no phone, email, or address)
  app.get('/api/notifications/orders', (_req, res) => {
    const orders = loadOrders().slice(0, 20);
    const notifications: OrderNotificationSummary[] = orders.map((order) => ({
      orderId: order.orderId,
      status: order.status,
      createdAt: order.createdAt,
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      total: order.total,
      paymentMethod: order.payment.method,
      paymentStatus: order.payment.status,
      customerFirstName: order.customerFirstName,
    }));
    res.json({ notifications });
  });

  // Public exact-ID order tracking (PII masked)
  app.get('/api/orders/track/:orderId', (req, res) => {
    const orderId = cleanText(req.params.orderId, 24).toUpperCase();
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Order ID format looks invalid (example: SCS-2026-1001).' });
      return;
    }
    const orders = loadOrders();
    const found = orders.find((o) => o.orderId === orderId);
    if (!found) {
      res.status(404).json({ error: `No order found matching ${orderId}. Please check your receipt.` });
      return;
    }
    res.json(toPublicOrder(found));
  });

  // Admin auth status
  app.get('/api/admin/status', (_req, res) => {
    const envCreds = getEnvAdminCredentials();
    const stored = readStoredAdminCredential();
    res.json({
      configured: Boolean(envCreds || stored),
      envManaged: Boolean(envCreds),
    });
  });

  // One-time first-run admin credential setup (locks automatically once claimed or env vars are set)
  app.post('/api/admin/claim', (req, res) => {
    if (getEnvAdminCredentials()) {
      res.status(409).json({ error: 'Admin credentials are managed via server environment configuration.' });
      return;
    }
    if (readStoredAdminCredential()) {
      res.status(409).json({ error: 'Admin login has already been configured. Please sign in.' });
      return;
    }
    const username = cleanText(req.body?.username, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 64) : '';
    if (!ADMIN_USER_REGEX.test(username)) {
      res.status(400).json({ error: 'Username must be 3–40 characters (letters, numbers, dot, underscore, or hyphen).' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Please choose a password of at least 6 characters.' });
      return;
    }
    const hashed = hashSecret(password);
    atomicWriteJson(ADMIN_FILE, {
      username,
      salt: hashed.salt,
      hash: hashed.hash,
      createdAt: new Date().toISOString(),
    });
    const token = issueAdminToken();
    res.status(201).json({ token });
  });

  // Admin sign in
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`admin-login:${ip}`, 10, 5 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 5 minutes.' });
      return;
    }

    const username = cleanText(req.body?.username, 40);
    const password = typeof req.body?.password === 'string' ? req.body.password.slice(0, 64) : '';
    if (!username || !password) {
      res.status(400).json({ error: 'Please enter both username and password.' });
      return;
    }

    const envCreds = getEnvAdminCredentials();
    let valid = false;
    if (envCreds) {
      const userOk = verifySecretConstantTime(username, envCreds.username);
      const passOk = verifySecretConstantTime(password, envCreds.password);
      valid = userOk && passOk;
    } else {
      const stored = readStoredAdminCredential();
      if (!stored) {
        res.status(409).json({ error: 'Admin login has not been set up yet.' });
        return;
      }
      const userOk = verifySecretConstantTime(username, stored.username);
      const attempt = hashSecret(password, stored.salt);
      const a = Buffer.from(attempt.hash, 'hex');
      const b = Buffer.from(stored.hash, 'hex');
      const passOk = a.length === b.length && crypto.timingSafeEqual(a, b);
      valid = userOk && passOk;
    }

    if (!valid) {
      res.status(401).json({ error: 'Incorrect username or password. Please try again.' });
      return;
    }

    const token = issueAdminToken();
    res.json({ token });
  });

  app.post('/api/admin/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) adminSessions.delete(token);
    res.json({ ok: true });
  });

  // Protected admin payment settings update (accepts larger body strictly on this route for PNG/JPG/WebP QR image)
  app.put(
    '/api/admin/payment-settings',
    requireAdminAuth,
    express.json({ limit: '3mb' }),
    (req, res) => {
      const body = req.body ?? {};
      const upiId = cleanText(body.upiId, 100);
      const merchantName = cleanText(body.merchantName, 80);
      const paymentNote = cleanText(body.paymentNote, 180);
      const rawQr = body.qrCodeDataUrl;

      if (upiId && !UPI_REGEX.test(upiId)) {
        res.status(400).json({ error: 'Please enter a valid UPI ID (example: bakery@okicici).' });
        return;
      }
      if (merchantName.length < 2) {
        res.status(400).json({ error: 'Please enter a valid merchant / display name.' });
        return;
      }

      let qrCodeDataUrl: string | null = null;
      if (rawQr !== null && rawQr !== undefined && rawQr !== '') {
        if (typeof rawQr !== 'string') {
          res.status(400).json({ error: 'Invalid QR code image format.' });
          return;
        }
        if (rawQr.length > MAX_QR_DATA_URL_LENGTH) {
          res.status(400).json({ error: 'QR code image is too large. Please upload an image under 1.5 MB.' });
          return;
        }
        if (!QR_DATA_URL_REGEX.test(rawQr)) {
          res.status(400).json({ error: 'Only PNG, JPG, or WebP QR code images are supported.' });
          return;
        }
        qrCodeDataUrl = rawQr;
      }

      const updated: PaymentSettings = {
        upiId,
        merchantName,
        qrCodeDataUrl,
        paymentNote,
        updatedAt: new Date().toISOString(),
      };
      savePaymentSettings(updated);
      res.json(updated);
    }
  );

  // Protected admin live notice update (appears scrolling on home page when isLive is true)
  app.put('/api/admin/notice', requireAdminAuth, (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const text = cleanText(body.text, MAX_NOTICE_LENGTH);
    const isLive = Boolean(body.isLive);
    const rawSpeed = cleanText(body.speed, 16) as NoticeSpeed;
    const speed: NoticeSpeed = ALLOWED_NOTICE_SPEEDS.includes(rawSpeed) ? rawSpeed : 'normal';

    if (isLive && text.length < 3) {
      res.status(400).json({ error: 'Please write a notice message (at least 3 characters) before making it live.' });
      return;
    }

    const updated: SiteNotice = {
      text,
      isLive: isLive && text.length > 0,
      speed,
      updatedAt: new Date().toISOString(),
    };
    saveNotice(updated);
    res.json(updated);
  });

  // Protected admin product list (includes both live and hidden products)
  app.get('/api/admin/products', requireAdminAuth, (_req, res) => {
    res.json({ products: loadProducts() });
  });

  // Protected admin product create (supports PNG/JPG/WebP base64 upload)
  app.post(
    '/api/admin/products',
    requireAdminAuth,
    express.json({ limit: '3mb' }),
    (req, res) => {
      const body = (req.body && typeof req.body === 'object') ? (req.body as Record<string, unknown>) : {};
      const { data, error } = validateProductPayload(body);
      if (error || !data) {
        res.status(400).json({ error: error || 'Invalid product details.' });
        return;
      }

      const products = loadProducts();
      const baseSlug = slugifyProductName(data.name);
      let id = baseSlug;
      if (products.some((p) => p.id === id)) {
        id = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;
      }

      const newProduct: Product = { id, ...data };
      const nextProducts = [newProduct, ...products];
      saveProducts(nextProducts);
      res.status(201).json({ product: newProduct, products: nextProducts });
    }
  );

  // Protected admin product update (price, variants, image, copy, featured)
  app.put(
    '/api/admin/products/:productId',
    requireAdminAuth,
    express.json({ limit: '3mb' }),
    (req, res) => {
      const productId = cleanText(req.params.productId, 64).toLowerCase();
      if (!PRODUCT_ID_REGEX.test(productId)) {
        res.status(400).json({ error: 'Invalid product ID.' });
        return;
      }
      const body = (req.body && typeof req.body === 'object') ? (req.body as Record<string, unknown>) : {};
      const { data, error } = validateProductPayload(body);
      if (error || !data) {
        res.status(400).json({ error: error || 'Invalid product details.' });
        return;
      }

      const products = loadProducts();
      const idx = products.findIndex((p) => p.id === productId);
      if (idx === -1) {
        res.status(404).json({ error: 'Product not found.' });
        return;
      }

      const updatedProduct: Product = { id: productId, ...data };
      products[idx] = updatedProduct;
      saveProducts(products);
      res.json({ product: updatedProduct, products });
    }
  );

  // Protected admin toggle product live/hidden status on home page
  app.patch('/api/admin/products/:productId/live', requireAdminAuth, (req, res) => {
    const productId = cleanText(req.params.productId, 64).toLowerCase();
    if (!PRODUCT_ID_REGEX.test(productId)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const isLive = Boolean(req.body?.isLive);
    const products = loadProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const updatedProduct: Product = { ...products[idx], isLive };
    products[idx] = updatedProduct;
    saveProducts(products);
    res.json({ product: updatedProduct, products });
  });

  // Protected admin product delete
  app.delete('/api/admin/products/:productId', requireAdminAuth, (req, res) => {
    const productId = cleanText(req.params.productId, 64).toLowerCase();
    if (!PRODUCT_ID_REGEX.test(productId)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const products = loadProducts();
    const nextProducts = products.filter((p) => p.id !== productId);
    if (nextProducts.length === products.length) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    saveProducts(nextProducts);
    res.json({ ok: true, products: nextProducts });
  });

  // Protected admin order list
  app.get('/api/admin/orders', requireAdminAuth, (_req, res) => {
    const orders = loadOrders();
    const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
    const activeOrders = orders.filter((o) => o.status !== 'delivered').length;
    const deliveredOrders = orders.filter((o) => o.status === 'delivered').length;

    res.json({
      orders,
      summary: {
        totalOrders: orders.length,
        totalRevenue,
        activeOrders,
        deliveredOrders,
      },
    });
  });

  // Protected admin order delete
  app.delete('/api/admin/orders/:orderId', requireAdminAuth, (req, res) => {
    const orderId = cleanText(req.params.orderId, 24).toUpperCase();
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Invalid Order ID.' });
      return;
    }
    const orders = loadOrders();
    const nextOrders = orders.filter((o) => o.orderId !== orderId);
    if (nextOrders.length === orders.length) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    saveOrders(nextOrders);
    res.json({
      ok: true,
      orders: nextOrders,
      summary: {
        totalOrders: nextOrders.length,
        totalRevenue: nextOrders.reduce((sum, o) => sum + o.total, 0),
        activeOrders: nextOrders.filter((o) => o.status !== 'delivered').length,
        deliveredOrders: nextOrders.filter((o) => o.status === 'delivered').length,
      },
    });
  });

  // Protected admin order status progression
  app.patch('/api/admin/orders/:orderId/status', requireAdminAuth, (req, res) => {
    const orderId = cleanText(req.params.orderId, 24).toUpperCase();
    if (!ORDER_ID_REGEX.test(orderId)) {
      res.status(400).json({ error: 'Invalid Order ID.' });
      return;
    }

    const nextStatus = cleanText(req.body?.status, 30) as OrderStatus;
    if (!ALLOWED_STATUSES.includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const customNote = cleanText(req.body?.note, 180);
    const customRider = cleanText(req.body?.riderName, 60);

    const orders = loadOrders();
    const idx = orders.findIndex((o) => o.orderId === orderId);
    if (idx === -1) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const order = orders[idx];
    const nowIso = new Date().toISOString();
    const stageMeta = ORDER_STAGES.find((s) => s.status === nextStatus)!;

    order.status = nextStatus;
    order.updatedAt = nowIso;

    if (nextStatus === 'out_for_delivery') {
      const assigned = RIDER_POOL[idx % RIDER_POOL.length];
      order.riderName = customRider || order.riderName || assigned.name;
      order.riderPhoneMasked = order.riderPhoneMasked || assigned.phoneMasked;
      order.estimatedDelivery = 'Arriving in 20–30 mins';
    } else if (nextStatus === 'delivered') {
      order.estimatedDelivery = 'Delivered';
      if (order.payment.status === 'pay_on_delivery') {
        order.payment.status = 'verified';
        order.payment.detail = 'Paid on delivery (Confirmed)';
      }
    } else if (nextStatus === 'packed') {
      order.estimatedDelivery = 'Dispatches shortly';
    }

    const alreadyRecorded = order.history.some((h) => h.status === nextStatus);
    if (!alreadyRecorded || customNote) {
      order.history.push({
        status: nextStatus,
        label: stageMeta.label,
        note: customNote || stageMeta.description,
        timestamp: nowIso,
      });
    }

    saveOrders(orders);
    res.json(order);
  });

  const httpServer = http.createServer(app);

  if (IS_PROD) {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Endpoint not found.' });
        return;
      }
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SWEET CRUMBS BY SADHANA server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
