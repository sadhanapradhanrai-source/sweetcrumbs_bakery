import {
  ArrowRight,
  Clock,
  Download,
  ExternalLink,
  Globe,
  Instagram,
  MapPin,
  Navigation,
  Phone,
  Search,
  Share2,
  X,
  Youtube,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_META,
  FREE_DELIVERY_THRESHOLD,
  PRODUCTS,
  formatINR,
  type OrderNotificationSummary,
  type Product,
  type ProductCategory,
  type PublicTrackedOrder,
  type SiteNotice,
} from '../shared/catalog';
import { AdminPanel } from './components/AdminPanel';
import { CartDrawer, type CartEntry } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { Header, type ActiveView } from './components/Header';
import { InstallGuideModal } from './components/InstallGuideModal';
import { NoticeTicker } from './components/NoticeTicker';
import { OrderNotificationsDrawer } from './components/OrderNotificationsDrawer';
import { OrderTracking } from './components/OrderTracking';
import { ProductDetailModal } from './components/ProductDetailModal';
import { ShareModal } from './components/ShareModal';
import { WhatsAppIcon } from './components/WhatsAppIcon';
import { usePWAInstall } from './hooks/usePWAInstall';
import { LANGUAGE_OPTIONS, TRANSLATIONS, type Language } from './i18n/translations';
import {
  fetchNotice,
  fetchOrderNotifications,
  fetchOrderQuote,
  fetchProducts,
} from './utils/api';

const CART_STORAGE_KEY = 'scs_cart_v1';
const RECENT_ORDERS_KEY = 'scs_recent_orders_v1';
const SEEN_NOTIF_KEY = 'scs_seen_order_ids_v1';
const LANG_STORAGE_KEY = 'scs_lang_v1';
const HERO_IMAGE_URL = '/src/assets/images/hero_bakery_spread_1798702255626.jpg';
const INSTAGRAM_URL = 'https://www.youtube.com/@sadhanapradhanrai3099';
const YOUTUBE_URL = 'https://www.youtube.com/@sadhanapradhanrai3099';
const WHATSAPP_URL = 'https://wa.me/917099668420';
const CALL_URL = 'tel:+917099668420';
const SHOP_ADDRESS =
  'H. No 16, Jyoti Bishnu Path, Gotanagar, Tetelia, Guwahati, Assam 781011';
const FULL_BAKERY_ADDRESS = `Sweet Crumbs By Sadhana, ${SHOP_ADDRESS}`;
const GOOGLE_MAPS_QUERY = encodeURIComponent(SHOP_ADDRESS);
const GOOGLE_ROAD_MAP_EMBED_URL = `https://maps.google.com/maps?q=${GOOGLE_MAPS_QUERY}&t=m&z=16&output=embed`;
const GOOGLE_DIRECTIONS_URL = `https://www.google.com/maps/dir/?api=1&destination=${GOOGLE_MAPS_QUERY}&travelmode=driving`;
const GOOGLE_MAPS_OPEN_URL = `https://www.google.com/maps/search/?api=1&query=${GOOGLE_MAPS_QUERY}`;

function readStoredLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === 'en' || raw === 'hi' || raw === 'as') return raw;
    return 'en';
  } catch {
    return 'en';
  }
}

function readStoredCart(): CartEntry[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartEntry[]) : [];
  } catch {
    return [];
  }
}

function readStoredRecentOrders(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('store');
  const [bannerVisible, setBannerVisible] = useState(true);
  const [language, setLanguage] = useState<Language>(() => readStoredLanguage());
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [notice, setNotice] = useState<SiteNotice | null>(null);

  const [category, setCategory] = useState<'all' | ProductCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [cart, setCart] = useState<CartEntry[]>(() => readStoredCart());
  const [recentOrderIds, setRecentOrderIds] = useState<string[]>(() => readStoredRecentOrders());
  const [trackOrderId, setTrackOrderId] = useState('');

  // Shared in-memory Admin Bearer token (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [orderNotifications, setOrderNotifications] = useState<OrderNotificationSummary[]>([]);
  const [seenOrderIds, setSeenOrderIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SEEN_NOTIF_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [installGuideOpen, setInstallGuideOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [serverDiscount, setServerDiscount] = useState(0);
  const [promoFeedback, setPromoFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const t = TRANSLATIONS[language];

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    let cancelled = false;
    const syncStorefront = () => {
      fetchProducts()
        .then((res) => {
          if (!cancelled && Array.isArray(res.products)) {
            setProducts(res.products);
            setProductsLoading(false);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setProducts((prev) => (prev.length > 0 ? prev : PRODUCTS));
            setProductsLoading(false);
          }
        });
      fetchNotice()
        .then((res) => {
          if (!cancelled) {
            setNotice(res);
          }
        })
        .catch(() => {
          // Keep current notice state if fetch fails
        });
    };

    syncStorefront();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncStorefront();
      }
    };
    const onFocus = () => syncStorefront();

    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    const intervalId =
      activeView === 'store' ? window.setInterval(syncStorefront, 15_000) : undefined;

    return () => {
      cancelled = true;
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [activeView]);

  // Persist non-sensitive seen notification IDs so badge survives refresh
  useEffect(() => {
    try {
      localStorage.setItem(SEEN_NOTIF_KEY, JSON.stringify(seenOrderIds.slice(0, 60)));
    } catch {
      // ignore storage errors
    }
  }, [seenOrderIds]);

  // Live poll order notifications every 10s so new orders light up the top bell icon
  useEffect(() => {
    let cancelled = false;
    let firstLoad = true;
    let knownIds = new Set<string>();

    const pollNotifications = () => {
      fetchOrderNotifications()
        .then((res) => {
          if (cancelled || !Array.isArray(res.notifications)) return;
          const incoming = res.notifications;
          if (!firstLoad) {
            const brandNew = incoming.find((item) => !knownIds.has(item.orderId));
            if (brandNew) {
              showToast(`New order received: ${brandNew.orderId}`);
            }
          }
          knownIds = new Set(incoming.map((item) => item.orderId));
          firstLoad = false;
          setOrderNotifications(incoming);
        })
        .catch(() => {
          // keep current notifications silently
        });
    };

    pollNotifications();
    const intervalId = window.setInterval(pollNotifications, 10_000);
    const onFocus = () => pollNotifications();
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Automatically open guided install view when customer arrives via direct install link (?install=1)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === '1') {
        setInstallGuideOpen(true);
        params.delete('install');
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
        window.history.replaceState({}, '', nextUrl);
      }
    } catch {
      // ignore URL errors
    }
  }, []);

  const handleTriggerInstall = async () => {
    if (isInstalled) {
      setInstallGuideOpen(true);
      return;
    }
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        showToast('SWEET CRUMBS BY SADHANA app installed!');
      }
      return;
    }
    setInstallGuideOpen(true);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(recentOrderIds));
    } catch {
      // ignore storage errors
    }
  }, [recentOrderIds]);

  // Keep promo discount synced with server when bag contents change
  useEffect(() => {
    if (!appliedPromo || cart.length === 0) {
      setServerDiscount(0);
      return;
    }
    let cancelled = false;
    fetchOrderQuote(
      cart.map((c) => ({
        productId: c.productId,
        variantId: c.variantId,
        quantity: c.quantity,
        isEggless: c.isEggless,
        cakeMessage: c.cakeMessage,
      })),
      appliedPromo
    )
      .then((q) => {
        if (!cancelled) {
          setServerDiscount(q.discount);
          setPromoFeedback({
            type: 'ok',
            message: `${appliedPromo} applied — saving ${formatINR(q.discount)}.`,
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setServerDiscount(0);
          setAppliedPromo('');
          setPromoFeedback({
            type: 'error',
            message: err instanceof Error ? err.message : 'Promo code removed.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [cart, appliedPromo]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const handleNavigate = (view: ActiveView, sectionId?: string) => {
    setActiveView(view);
    if (view === 'store' && sectionId) {
      window.setTimeout(() => {
        if (sectionId === 'top') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const addToCart = (args: {
    product: Product;
    variantId: string;
    quantity: number;
    isEggless: boolean;
    cakeMessage?: string;
  }) => {
    const cleanMsg = (args.cakeMessage || '').trim();
    const key = `${args.product.id}::${args.variantId}::${args.isEggless ? 'eg' : 'cl'}::${cleanMsg}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(20, item.quantity + args.quantity) }
            : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: args.product.id,
          variantId: args.variantId,
          quantity: args.quantity,
          isEggless: args.isEggless,
          cakeMessage: cleanMsg || undefined,
        },
      ];
    });

    showToast(
      t.toastAdded(
        language === 'en'
          ? args.product.name
          : (t.products[args.product.id]?.name ?? args.product.name)
      )
    );
  };

  const handleOrderNow = (args: {
    product: Product;
    variantId: string;
    quantity: number;
    isEggless: boolean;
    cakeMessage?: string;
  }) => {
    const cleanMsg = (args.cakeMessage || '').trim();
    const key = `${args.product.id}::${args.variantId}::${args.isEggless ? 'eg' : 'cl'}::${cleanMsg}`;

    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev;
      }
      return [
        ...prev,
        {
          key,
          productId: args.product.id,
          variantId: args.variantId,
          quantity: args.quantity,
          isEggless: args.isEggless,
          cakeMessage: cleanMsg || undefined,
        },
      ];
    });
    setCartOpen(false);
    setCheckoutOpen(true);
  };

  const handleProductsChange = (nextProducts: Product[]) => {
    setProducts(nextProducts);
    setCart((prev) =>
      prev.filter((item) => {
        const prod = nextProducts.find((p) => p.id === item.productId);
        return Boolean(prod && prod.variants.some((v) => v.id === item.variantId));
      })
    );
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? { ...item, quantity: Math.min(20, item.quantity + delta) }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setAppliedPromo('');
      setServerDiscount(0);
      setPromoFeedback(null);
      return;
    }
    try {
      const q = await fetchOrderQuote(
        cart.map((c) => ({
          productId: c.productId,
          variantId: c.variantId,
          quantity: c.quantity,
          isEggless: c.isEggless,
          cakeMessage: c.cakeMessage,
        })),
        code
      );
      setAppliedPromo(code);
      setServerDiscount(q.discount);
      setPromoFeedback({
        type: 'ok',
        message: `${code} applied — saving ${formatINR(q.discount)}.`,
      });
    } catch (err) {
      setAppliedPromo('');
      setServerDiscount(0);
      setPromoFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Invalid promo code.',
      });
    }
  };

  const handleOrderSuccess = (order: PublicTrackedOrder) => {
    setCart([]);
    setPromoCode('');
    setAppliedPromo('');
    setServerDiscount(0);
    setPromoFeedback(null);
    setRecentOrderIds((prev) => [order.orderId, ...prev.filter((id) => id !== order.orderId)].slice(0, 6));
    fetchProducts()
      .then((res) => {
        if (Array.isArray(res.products)) setProducts(res.products);
      })
      .catch(() => {});
    fetchOrderNotifications()
      .then((res) => {
        if (Array.isArray(res.notifications)) setOrderNotifications(res.notifications);
      })
      .catch(() => {});
  };

  const openTrackingFor = (orderId: string) => {
    setTrackOrderId(orderId);
    setActiveView('track');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getDisplayProduct = (product: Product) => {
    const seed = PRODUCTS.find((p) => p.id === product.id);
    const localized = language === 'en' ? undefined : t.products[product.id];
    const name =
      localized && (!seed || product.name === seed.name)
        ? localized.name
        : product.name;
    const shortDescription =
      localized && (!seed || product.shortDescription === seed.shortDescription)
        ? localized.shortDescription
        : product.shortDescription;
    const noteLine =
      localized && (!seed || product.noteLine === seed.noteLine)
        ? localized.noteLine
        : product.noteLine;
    return { name, shortDescription, noteLine };
  };

  const filteredProducts = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      if (product.isLive === false) return false;
      if (category !== 'all' && product.category !== category) return false;
      if (!needle) return true;
      const localized = t.products[product.id];
      const localizedCat = t.categories[product.category].toLowerCase();
      return (
        product.name.toLowerCase().includes(needle) ||
        product.shortDescription.toLowerCase().includes(needle) ||
        product.category.toLowerCase().includes(needle) ||
        localizedCat.includes(needle) ||
        (localized?.name.toLowerCase().includes(needle) ?? false) ||
        (localized?.shortDescription.toLowerCase().includes(needle) ?? false)
      );
    });
  }, [products, category, searchQuery, t]);

  const featuredProducts = filteredProducts.filter((p) => p.featured);
  const pantryProducts = filteredProducts.filter((p) => !p.featured);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const seenSet = new Set(seenOrderIds);
  const unreadNotifications = orderNotifications.filter((n) => !seenSet.has(n.orderId)).length;

  const markOrderRead = (orderId: string) => {
    setSeenOrderIds((prev) => (prev.includes(orderId) ? prev : [orderId, ...prev].slice(0, 60)));
  };

  const markAllNotificationsRead = () => {
    const allIds = orderNotifications.map((n) => n.orderId);
    setSeenOrderIds((prev) => Array.from(new Set([...allIds, ...prev])).slice(0, 60));
  };

  return (
    <div id="top" className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#1C1917]">
      {bannerVisible && (
        <div className="bg-[#4A1F24] text-[#FAF9F6]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 text-xs sm:px-6 lg:px-8">
            <p className="truncate">
              {t.banner.pureVeg}
              <span className="mx-2 opacity-60" aria-hidden="true">·</span>
              {t.banner.freshOrder}
              <span className="mx-2 opacity-60" aria-hidden="true">·</span>
              {t.banner.freeDeliveryPrefix} {formatINR(FREE_DELIVERY_THRESHOLD)} ({t.banner.codeLabel}{' '}
              <span className="font-mono font-medium">SWEET10</span>)
            </p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-[#FAF9F6]/80 hover:text-white"
              aria-label={t.banner.dismissLabel}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <Header
        activeView={activeView}
        cartCount={cartCount}
        unreadNotifications={unreadNotifications}
        labels={t.nav}
        onNavigate={handleNavigate}
        onOpenNotifications={() => setNotificationsOpen(true)}
        onOpenCart={() => setCartOpen(true)}
      />

      {/* Highlighted Top Bar: Language Toggle + Install App + Share & PDF */}
      <div className="border-b border-[#D8BE94] bg-[#F7EFE2]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#4A1F24]">
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[#FAF9F6]">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span>{t.languageLabel}</span>
            </div>

            <div
              className="flex items-center gap-1 rounded-full border border-[#D8BE94] bg-white p-1 shadow-xs"
              role="group"
              aria-label="Select website language"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setLanguage(opt.code)}
                    className={`min-h-[32px] cursor-pointer rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${
                      active
                        ? 'bg-[#4A1F24] text-[#FAF9F6] shadow-sm'
                        : 'text-[#4A1F24] hover:bg-[#F7EFE2]'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTriggerInstall}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#2F5233] px-4 text-xs font-semibold text-white whitespace-nowrap shrink-0 shadow-xs transition-colors hover:bg-[#244027]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{isInstalled ? t.appInstalledBtn : t.installAppBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[#4A1F24] bg-white px-4 text-xs font-semibold text-[#4A1F24] whitespace-nowrap shrink-0 shadow-xs transition-colors hover:bg-[#4A1F24] hover:text-[#FAF9F6]"
            >
              <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t.shareBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {activeView === 'store' && notice?.isLive && notice.text.trim() && (
        <NoticeTicker text={notice.text} speed={notice.speed} />
      )}

      <main className="flex-1">
        {activeView === 'track' && (
          <OrderTracking
            initialOrderId={trackOrderId}
            recentOrderIds={recentOrderIds}
            onBackToMenu={() => handleNavigate('store', 'menu')}
          />
        )}

        {activeView === 'admin' && (
          <AdminPanel
            token={adminToken}
            onTokenChange={setAdminToken}
            products={products}
            onProductsChange={handleProductsChange}
            onNoticeChange={setNotice}
            onOrdersUpdated={() => {
              fetchOrderNotifications()
                .then((res) => {
                  if (Array.isArray(res.notifications)) setOrderNotifications(res.notifications);
                })
                .catch(() => {});
            }}
            onOpenTrack={openTrackingFor}
          />
        )}

        {activeView === 'store' && (
          <>
            {/* Section 1: Storefront Hero */}
            <section className="mx-auto max-w-6xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pb-16">
              <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
                <div className="flex flex-col justify-center lg:col-span-5">
                  <p className="text-xs font-medium text-[#2F5233]">
                    {t.hero.kicker}
                  </p>
                  <h1 className="mt-4 font-display text-[clamp(2.15rem,4vw,3.35rem)] font-medium leading-[1.12] tracking-tight text-[#1C1917]">
                    {t.hero.title}
                  </h1>
                  <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#57534E]">
                    {t.hero.subtitle}
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleNavigate('store', 'menu')}
                      className="inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-lg bg-[#4A1F24] px-6 py-3 text-sm font-medium text-[#FAF9F6] whitespace-nowrap transition-colors hover:bg-[#361519]"
                    >
                      <span>{t.hero.primaryCta}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNavigate('track')}
                      className="min-h-[46px] cursor-pointer px-2 py-2 text-sm font-medium text-[#1C1917] underline decoration-[#E4E0D8] underline-offset-8 whitespace-nowrap transition-colors hover:decoration-[#4A1F24]"
                    >
                      {t.hero.secondaryCta}
                    </button>
                  </div>
                </div>

                <div className="overflow-hidden rounded-2xl bg-[#F3F1EC] lg:col-span-7">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt={t.hero.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="aspect-[16/10] w-full object-cover lg:aspect-auto lg:h-full"
                    />
                  ) : (
                    <div className="flex aspect-[16/10] w-full items-center justify-center bg-[#F3F1EC] p-8 text-center lg:h-full">
                      <p className="font-display text-3xl text-[#1C1917]">SWEET CRUMBS BY SADHANA</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Full-width commitment row below hero split */}
              <div className="mt-12 grid grid-cols-2 divide-y divide-[#E4E0D8] border-y border-[#E4E0D8] md:grid-cols-4 md:divide-x md:divide-y-0">
                {t.commitments.map((item, idx) => (
                  <div
                    key={item.title}
                    className={`py-5 ${
                      idx === 0
                        ? 'pr-4 md:px-6 md:first:pl-0'
                        : idx === 1
                          ? 'pl-4 md:px-6'
                          : idx === 2
                            ? 'pr-4 md:px-6'
                            : 'pl-4 md:px-6 md:last:pr-0'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#1C1917]">{item.title}</p>
                    <p className="mt-1 text-xs text-[#57534E]">{item.sub}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 2: Signature Collection & Full Menu */}
            <section id="menu" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
              <div className="flex flex-col justify-between gap-6 border-b border-[#E4E0D8] pb-6 lg:flex-row lg:items-end">
                <div>
                  <p className="text-xs font-medium text-[#2F5233]">
                    {t.menu.kicker}
                  </p>
                  <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#1C1917] sm:text-4xl">
                    {t.menu.heading}
                  </h2>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.menu.searchPlaceholder}
                    aria-label={t.menu.searchAria}
                    className="min-h-[40px] w-full rounded-lg border border-[#E4E0D8] bg-white pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#A8A29E] sm:w-64"
                  />
                </div>
              </div>

              {/* Interactive category filter tabs */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F3F1EC] p-1" role="tablist" aria-label="Filter by category">
                  {CATEGORY_META.map((cat) => {
                    const active = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setCategory(cat.id)}
                        className={`min-h-[38px] cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-white text-[#1C1917] shadow-sm'
                            : 'text-[#57534E] hover:text-[#1C1917]'
                        }`}
                      >
                        {t.categories[cat.id]}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-[#57534E] tabular-nums">
                  {t.menu.showingCount(filteredProducts.length)}
                </p>
              </div>

              {productsLoading ? (
                <div className="mt-8 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
                  {[0, 1, 2].map((idx) => (
                    <div key={idx} className="animate-pulse">
                      <div className="aspect-[4/3] w-full rounded-xl bg-[#EAE6DE]" />
                      <div className="mt-4 h-3 w-24 rounded bg-[#EAE6DE]" />
                      <div className="mt-2 h-5 w-48 rounded bg-[#EAE6DE]" />
                      <div className="mt-2 h-4 w-full rounded bg-[#EAE6DE]" />
                    </div>
                  ))}
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="mt-12 rounded-xl border border-[#E4E0D8] bg-white px-6 py-16 text-center">
                  <p className="font-display text-xl text-[#1C1917]">{t.menu.emptyTitle}</p>
                  <p className="mt-2 text-sm text-[#57534E]">
                    {t.menu.emptySubtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory('all');
                      setSearchQuery('');
                    }}
                    className="mt-5 min-h-[40px] cursor-pointer rounded-lg border border-[#1C1917] px-5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                  >
                    {t.menu.showAll}
                  </button>
                </div>
              ) : (
                <>
                  {/* Photographed Signature Cards */}
                  {featuredProducts.length > 0 && (
                    <div className="mt-8 grid grid-cols-1 gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                      {featuredProducts.map((product) => {
                        const baseVariant = product.variants[0];
                        const { name: displayName, shortDescription: displayDesc } = getDisplayProduct(product);
                        return (
                          <article
                            key={product.id}
                            className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedProduct(product)}
                              className="block w-full cursor-pointer overflow-hidden rounded-xl bg-[#F3F1EC] text-left"
                            >
                              {product.imageUrl ? (
                                <img
                                  src={product.imageUrl}
                                  alt={displayName}
                                  referrerPolicy="no-referrer"
                                  className="aspect-[4/3] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                                />
                              ) : (
                                <div className="flex aspect-[4/3] items-center justify-center p-6 text-center font-display text-2xl text-[#1C1917]">
                                  {displayName}
                                </div>
                              )}
                            </button>

                            <div className="mt-4 flex flex-1 flex-col">
                              <p className="text-xs font-medium text-[#57534E]">
                                {t.categories[product.category]}
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                {product.variants.length > 1
                                  ? `${t.menu.fromPrefix} ${baseVariant.label.split(' ')[0]} ${baseVariant.label.split(' ')[1] || ''}`.trim()
                                  : baseVariant.label}
                              </p>
                              <button
                                type="button"
                                onClick={() => setSelectedProduct(product)}
                                className="mt-1 cursor-pointer text-left text-base font-semibold leading-snug text-[#1C1917] hover:text-[#4A1F24]"
                              >
                                {displayName}
                              </button>
                              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#57534E]">
                                {displayDesc}
                              </p>
                              <p className="mt-2 text-xs font-medium text-[#2F5233]">
                                {t.menu.pureVegLine}
                              </p>
                              {typeof product.stockQuantity === 'number' && (
                                <p
                                  className={`mt-1 text-xs font-semibold tabular-nums ${
                                    product.stockQuantity <= 0 ? 'text-[#9B1C1C]' : 'text-[#4A1F24]'
                                  }`}
                                >
                                  {product.stockQuantity <= 0
                                    ? 'Out of Stock'
                                    : `${product.stockQuantity} left`}
                                </p>
                              )}

                              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
                                <span className="text-[15px] font-semibold text-[#1C1917] tabular-nums">
                                  {formatINR(baseVariant.price)}
                                </span>
                                <button
                                  type="button"
                                  disabled={product.stockQuantity === 0}
                                  onClick={() =>
                                    handleOrderNow({
                                      product,
                                      variantId: baseVariant.id,
                                      quantity: 1,
                                      isEggless: true,
                                    })
                                  }
                                  className="inline-flex min-h-[38px] cursor-pointer items-center rounded-lg bg-[#4A1F24] px-4 text-xs font-medium text-[#FAF9F6] whitespace-nowrap hover:bg-[#361519] disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  {product.stockQuantity === 0 ? 'Out of Stock' : t.menu.orderNowBtn}
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}

                  {/* Editorial Typographic Pantry Menu (Secondary items) */}
                  {pantryProducts.length > 0 && (
                    <div className="mt-14 border-t border-[#E4E0D8] pt-10">
                      <div className="flex flex-wrap items-baseline justify-between gap-4">
                        <h3 className="font-display text-2xl font-medium text-[#1C1917]">
                          {t.menu.dailyOvenHeading}
                        </h3>
                        <span className="text-xs text-[#57534E]">{t.menu.customizeHint}</span>
                      </div>

                      <div className="mt-6 grid grid-cols-1 divide-y divide-[#E4E0D8] border-y border-[#E4E0D8] md:grid-cols-2 md:divide-y-0">
                        {pantryProducts.map((product, idx) => {
                          const baseVariant = product.variants[0];
                          const isEvenCol = idx % 2 === 1;
                          const {
                            name: displayName,
                            shortDescription: displayDesc,
                            noteLine: displayNote,
                          } = getDisplayProduct(product);
                          return (
                            <article
                              key={product.id}
                              className={`flex flex-col justify-between gap-4 py-6 sm:flex-row sm:items-center ${
                                isEvenCol ? 'md:border-l md:border-[#E4E0D8] md:pl-8' : 'md:pr-8'
                              } ${idx >= 2 ? 'md:border-t md:border-[#E4E0D8]' : ''}`}
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                                {product.imageUrl && (
                                  <button
                                    type="button"
                                    onClick={() => setSelectedProduct(product)}
                                    className="h-18 w-18 shrink-0 cursor-pointer overflow-hidden rounded-lg bg-[#F3F1EC]"
                                  >
                                    <img
                                      src={product.imageUrl}
                                      alt={displayName}
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                  </button>
                                )}
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs text-[#57534E]">
                                    {t.categories[product.category]}
                                    <span className="mx-1.5" aria-hidden="true">·</span>
                                    {displayNote}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedProduct(product)}
                                    className="mt-1 cursor-pointer text-left font-display text-lg font-medium text-[#1C1917] hover:text-[#4A1F24]"
                                  >
                                    {displayName}
                                  </button>
                                  <p className="mt-1 text-sm leading-relaxed text-[#57534E]">
                                    {displayDesc}
                                  </p>
                                  <p className="mt-1.5 text-xs font-medium text-[#2F5233]">
                                    {t.menu.pureVegLine}
                                  </p>
                                  {typeof product.stockQuantity === 'number' && (
                                    <p
                                      className={`mt-1 text-xs font-semibold tabular-nums ${
                                        product.stockQuantity <= 0 ? 'text-[#9B1C1C]' : 'text-[#4A1F24]'
                                      }`}
                                    >
                                      {product.stockQuantity <= 0
                                        ? 'Out of Stock'
                                        : `${product.stockQuantity} left`}
                                    </p>
                                  )}
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2.5">
                                <div className="text-left sm:text-right">
                                  <p className="text-[15px] font-semibold text-[#1C1917] tabular-nums">
                                    {formatINR(baseVariant.price)}
                                  </p>
                                  <p className="text-[11px] text-[#57534E]">{baseVariant.label}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={product.stockQuantity === 0}
                                  onClick={() =>
                                    handleOrderNow({
                                      product,
                                      variantId: baseVariant.id,
                                      quantity: 1,
                                      isEggless: true,
                                    })
                                  }
                                  className="inline-flex min-h-[38px] cursor-pointer items-center rounded-lg bg-[#4A1F24] px-4 text-xs font-medium text-[#FAF9F6] whitespace-nowrap hover:bg-[#361519] transition-colors disabled:cursor-not-allowed disabled:opacity-45"
                                >
                                  {product.stockQuantity === 0 ? 'Out of Stock' : t.menu.orderNowBtn}
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </section>

            {/* Section 3: Our Story & Attributable Proof */}
            <section id="story" className="scroll-mt-20 border-t border-[#E4E0D8] bg-[#F3F1EC]/65">
              <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
                <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <p className="text-xs font-medium text-[#57534E]">{t.story.kicker}</p>
                    <h2 className="mt-2 font-display text-3xl font-medium leading-tight text-[#1C1917]">
                      {t.story.heading}
                    </h2>
                    <p className="mt-4 text-[15px] leading-relaxed text-[#57534E]">
                      {t.story.paragraph}
                    </p>
                    <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-[#E4E0D8] pt-6">
                      <div>
                        <dt className="text-xs text-[#57534E]">{t.story.dailyBatchesLabel}</dt>
                        <dd className="mt-1 font-display text-2xl font-medium text-[#1C1917] tabular-nums">
                          {t.story.dailyBatchesValue}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-[#57534E]">{t.story.freeDeliveryLabel}</dt>
                        <dd className="mt-1 font-display text-2xl font-medium text-[#1C1917] tabular-nums">
                          {formatINR(FREE_DELIVERY_THRESHOLD)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="divide-y divide-[#E4E0D8] lg:col-span-7">
                    {t.testimonials.map((item) => (
                      <blockquote key={item.name} className="py-6 first:pt-0 last:pb-0">
                        <p className="text-[15px] leading-relaxed text-[#1C1917]">“{item.quote}”</p>
                        <footer className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-[#57534E]">
                          <span className="font-semibold text-[#1C1917]">{item.name}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.area}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.order}</span>
                        </footer>
                      </blockquote>
                    ))}
                  </div>
                </div>
              </div>
            </section>
            {/* Section 3b: Location & Google Road Map */}
            <section id="location" className="border-t border-[#E4E0D8] bg-[#FAF9F6] py-16 sm:py-20">
              <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
                  <div className="flex flex-col justify-between gap-6 lg:col-span-5">
                    <div>
                      <p className="text-[11px] font-medium tracking-[0.14em] text-[#4A1F24] uppercase">
                        {t.location.kicker}
                      </p>
                      <h2 className="mt-2 font-display text-3xl font-medium tracking-tight text-[#1C1917] sm:text-4xl">
                        {t.location.heading}
                      </h2>

                      <div className="mt-6 rounded-xl border border-[#E4E0D8] bg-white p-5">
                        <div className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#4A1F24]/10 text-[#4A1F24]">
                            <MapPin className="h-4.5 w-4.5" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#57534E] uppercase">
                              {t.location.addressLabel}
                            </p>
                            <p className="mt-1 font-display text-base font-semibold text-[#1C1917]">
                              Sweet Crumbs By Sadhana
                            </p>
                            <address className="mt-1 not-italic text-sm leading-relaxed text-[#44403C]">
                              H. No 16, Jyoti Bishnu Path,
                              <br />
                              Gotanagar, Tetelia,
                              <br />
                              Guwahati, Assam 781011
                            </address>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2.5 border-t border-[#E4E0D8] pt-4 text-xs text-[#57534E]">
                          <Clock className="h-4 w-4 shrink-0 text-[#4A1F24]" aria-hidden="true" />
                          <span>
                            <strong className="font-medium text-[#1C1917]">
                              {t.location.hoursLabel}:
                            </strong>{' '}
                            {t.location.hoursValue}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <a
                        href={GOOGLE_DIRECTIONS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#4A1F24] px-5 text-sm font-medium text-[#FAF9F6] whitespace-nowrap transition-colors hover:bg-[#361519] sm:flex-none"
                      >
                        <Navigation className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{t.location.directionsBtn}</span>
                      </a>
                      <a
                        href={GOOGLE_MAPS_OPEN_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-[#E4E0D8] bg-white px-5 text-sm font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#4A1F24] hover:text-[#4A1F24]"
                      >
                        <ExternalLink className="h-4 w-4 shrink-0 text-[#4A1F24]" aria-hidden="true" />
                        <span>{t.location.openMapBtn}</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col overflow-hidden rounded-xl border border-[#E4E0D8] bg-white shadow-sm lg:col-span-7">
                    <div className="relative h-[320px] w-full bg-[#F2EFE9] sm:h-[380px] lg:h-full lg:min-h-[380px]">
                      <iframe
                        title={`Google Road Map — ${FULL_BAKERY_ADDRESS}`}
                        src={GOOGLE_ROAD_MAP_EMBED_URL}
                        className="h-full w-full border-0"
                        loading="lazy"
                        allowFullScreen
                        referrerPolicy="no-referrer-when-downgrade"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E0D8] bg-[#FAF9F6] px-4 py-2.5 text-xs text-[#57534E]">
                      <span className="flex items-center gap-1.5 font-medium text-[#1C1917]">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4A1F24]" aria-hidden="true" />
                        <span>{FULL_BAKERY_ADDRESS}</span>
                      </span>
                      <span className="text-[11px] text-[#78716C]">{t.location.roadMapNote}</span>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Section 4: Footer */}
      <footer className="border-t border-[#E4E0D8] bg-[#FAF9F6]">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
            <div>
              <p className="font-display text-lg font-semibold text-[#1C1917]">
                SWEET CRUMBS BY SADHANA
              </p>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#57534E]">
                {t.footer.tagline}
              </p>
              <address className="mt-3 flex max-w-md items-start gap-2 not-italic text-xs leading-relaxed text-[#1C1917]">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4A1F24]" aria-hidden="true" />
                <span>{FULL_BAKERY_ADDRESS}</span>
              </address>
            </div>

            <div className="flex flex-col gap-5 md:items-end">
              <div className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-[#57534E]">
                <button
                  type="button"
                  onClick={() => handleNavigate('store', 'menu')}
                  className="cursor-pointer hover:text-[#1C1917]"
                >
                  {t.nav.menu}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('track')}
                  className="cursor-pointer hover:text-[#1C1917]"
                >
                  {t.nav.trackOrder}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('store', 'story')}
                  className="cursor-pointer hover:text-[#1C1917]"
                >
                  {t.nav.ourStory}
                </button>
                <button
                  type="button"
                  onClick={() => handleNavigate('admin')}
                  className="cursor-pointer hover:text-[#1C1917]"
                >
                  {t.nav.orderAdmin}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#E4E0D8] bg-white px-3.5 text-xs font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#4A1F24] hover:text-[#4A1F24]"
                >
                  <Instagram className="h-4 w-4 text-[#4A1F24]" aria-hidden="true" />
                  <span>Instagram</span>
                </a>
                <a
                  href={YOUTUBE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#E4E0D8] bg-white px-3.5 text-xs font-medium text-[#1C1917] whitespace-nowrap transition-colors hover:border-[#4A1F24] hover:text-[#4A1F24]"
                >
                  <Youtube className="h-4 w-4 text-[#4A1F24]" aria-hidden="true" />
                  <span>YouTube</span>
                </a>
                <a
                  href={CALL_URL}
                  aria-label="Call bakery directly"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#4A1F24]/30 bg-[#4A1F24]/6 px-3.5 text-xs font-medium text-[#4A1F24] whitespace-nowrap transition-colors hover:bg-[#4A1F24] hover:text-white"
                >
                  <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <a
                  href={WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#1B7A43]/35 bg-[#1B7A43]/10 px-3.5 text-xs font-medium text-[#1B7A43] whitespace-nowrap transition-colors hover:bg-[#1B7A43] hover:text-white"
                >
                  <WhatsAppIcon className="h-4 w-4 shrink-0" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col justify-between gap-2 border-t border-[#E4E0D8] pt-6 text-xs text-[#57534E] sm:flex-row">
            <p>© {new Date().getFullYear()} SWEET CRUMBS BY SADHANA. {t.footer.rights}</p>
            <p>{t.footer.sandboxNote}</p>
          </div>
        </div>
      </footer>

      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
        <a
          href={CALL_URL}
          aria-label="Call bakery directly"
          title="Call"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#E4E0D8] bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] shadow-lg transition-transform hover:scale-105 hover:bg-[#361519] sm:w-auto"
        >
          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Call</span>
        </a>
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="WhatsApp"
          className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#1B7A43] text-white shadow-lg transition-transform hover:scale-105 hover:bg-[#156336]"
        >
          <WhatsAppIcon className="h-6 w-6" />
        </a>
      </div>

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAdd={(args) => addToCart(args)}
        onOrderNow={(args) => handleOrderNow(args)}
      />

      <CartDrawer
        open={cartOpen}
        items={cart}
        products={products}
        promoCode={promoCode}
        onPromoChange={setPromoCode}
        promoFeedback={promoFeedback}
        onApplyPromo={handleApplyPromo}
        onUpdateQty={updateCartQty}
        onRemove={removeCartItem}
        onClose={() => setCartOpen(false)}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
        serverDiscount={serverDiscount}
      />

      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        appliedPromoCode={appliedPromo}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
        onTrackOrder={openTrackingFor}
      />

      <ShareModal
        open={shareOpen}
        products={products}
        whatsappUrl={WHATSAPP_URL}
        callUrl={CALL_URL}
        youtubeUrl={YOUTUBE_URL}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        onTriggerInstall={handleTriggerInstall}
        onClose={() => setShareOpen(false)}
      />

      <InstallGuideModal
        open={installGuideOpen}
        isIOS={isIOS}
        isInstalled={isInstalled}
        onClose={() => setInstallGuideOpen(false)}
      />

      <OrderNotificationsDrawer
        open={notificationsOpen}
        notifications={orderNotifications}
        seenOrderIds={seenOrderIds}
        adminToken={adminToken}
        onAdminTokenChange={setAdminToken}
        onMarkAllRead={markAllNotificationsRead}
        onMarkRead={markOrderRead}
        onOpenAdmin={() => handleNavigate('admin')}
        onOpenTrack={openTrackingFor}
        onClose={() => setNotificationsOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-[#1C1917] px-4 py-2.5 text-xs font-medium text-[#FAF9F6] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
