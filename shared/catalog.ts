export type ProductCategory = 'cakes' | 'pastries' | 'cookies' | 'namkeen';

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  shortDescription: string;
  description: string;
  ingredients: string;
  shelfLife: string;
  egglessAvailable: boolean;
  egglessOnly: boolean;
  featured: boolean;
  isLive?: boolean;
  stockQuantity?: number | null;
  allowCakeMessage: boolean;
  imageUrl?: string;
  noteLine: string;
  variants: ProductVariant[];
}

export type OrderStatus =
  | 'confirmed'
  | 'baking'
  | 'packed'
  | 'out_for_delivery'
  | 'delivered';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'cod';

export interface CartItemInput {
  productId: string;
  variantId: string;
  quantity: number;
  isEggless: boolean;
  cakeMessage?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  category: ProductCategory;
  variantId: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isEggless: boolean;
  cakeMessage?: string;
}

export interface StatusEvent {
  status: OrderStatus;
  label: string;
  note: string;
  timestamp: string;
}

export interface OrderQuote {
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCodeApplied: string | null;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  tax: number;
  total: number;
}

export interface PublicTrackedOrder {
  orderId: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  estimatedDelivery: string;
  deliverySlot: string;
  customerFirstName: string;
  maskedPhone: string;
  city: string;
  pincode: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCodeApplied: string | null;
  deliveryFee: number;
  tax: number;
  total: number;
  payment: {
    method: PaymentMethod;
    status: 'verified' | 'pay_on_delivery';
    reference: string;
    detail: string;
  };
  riderName?: string;
  riderPhoneMasked?: string;
  history: StatusEvent[];
}

export interface AdminOrderRecord extends PublicTrackedOrder {
  customerName: string;
  phone: string;
  email: string;
  address: string;
  landmark: string;
  deliveryNote: string;
}

export interface PaymentSettings {
  upiId: string;
  merchantName: string;
  qrCodeDataUrl: string | null;
  paymentNote: string;
  updatedAt: string;
}

export type NoticeSpeed = 'slow' | 'normal' | 'fast';

export interface SiteNotice {
  text: string;
  isLive: boolean;
  speed: NoticeSpeed;
  updatedAt: string;
}

export interface OrderNotificationSummary {
  orderId: string;
  status: OrderStatus;
  createdAt: string;
  itemCount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'verified' | 'pay_on_delivery';
  customerFirstName: string;
}

export const FREE_DELIVERY_THRESHOLD = 799;
export const STANDARD_DELIVERY_FEE = 49;
export const GST_RATE = 0.05;

export const PROMO_CODES: Record<string, { percentOff: number; minOrder: number; label: string }> = {
  SWEET10: { percentOff: 10, minOrder: 400, label: '10% off orders above ₹400' },
  SADHANA15: { percentOff: 15, minOrder: 1200, label: '15% off celebration orders above ₹1,200' },
};

export const DELIVERY_SLOTS = [
  { id: 'express', label: 'Express Delivery (75–90 mins)', hint: 'Available till 8:30 PM' },
  { id: 'evening', label: 'Today Evening (5:00 PM – 8:00 PM)', hint: 'Fresh afternoon batch' },
  { id: 'morning', label: 'Tomorrow Morning (9:00 AM – 12:00 PM)', hint: 'Ideal for breakfast & gifting' },
] as const;

export const ORDER_STAGES: {
  status: OrderStatus;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    status: 'confirmed',
    label: 'Order Confirmed',
    shortLabel: 'Confirmed',
    description: 'Order received and payment details verified.',
  },
  {
    status: 'baking',
    label: 'Freshly Made After Order',
    shortLabel: 'Making Fresh',
    description: '100% Pure Veg — prepared fresh in Sadhana’s kitchen after your order.',
  },
  {
    status: 'packed',
    label: 'Quality Check & Packing',
    shortLabel: 'Packed',
    description: 'Chilled, sealed, and boxed for safe transit.',
  },
  {
    status: 'out_for_delivery',
    label: 'Out for Delivery',
    shortLabel: 'On the Way',
    description: 'Handed over to our insulated delivery rider.',
  },
  {
    status: 'delivered',
    label: 'Delivered',
    shortLabel: 'Delivered',
    description: 'Safely delivered to your doorstep.',
  },
];

export const CATEGORY_META: { id: 'all' | ProductCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'cakes', label: 'Cakes' },
  { id: 'pastries', label: 'Pastries' },
  { id: 'cookies', label: 'Cookies' },
  { id: 'namkeen', label: 'Namkeen' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'belgian-truffle-cake',
    name: 'Belgian Chocolate Truffle Cake',
    category: 'cakes',
    shortDescription: 'Silky dark ganache layered over moist Dutch-process cocoa sponge.',
    description:
      'Our flagship celebration cake built with three layers of tender dark chocolate sponge, whipped 55% couverture ganache, and a glossy mirror drip finished with hand-curled chocolate shavings.',
    ingredients: 'Couverture dark chocolate, cultured cream, Dutch cocoa, organic flour, raw cane sugar, vanilla bean.',
    shelfLife: 'Best within 48 hours refrigerated',
    egglessAvailable: true,
    egglessOnly: true,
    featured: true,
    allowCakeMessage: true,
    imageUrl: '/src/assets/images/product_chocolate_cake_1798702255198.jpg',
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: '500g', label: '500 g (Serves 4–6)', price: 699 },
      { id: '1kg', label: '1 kg (Serves 8–10)', price: 1299 },
      { id: '1.5kg', label: '1.5 kg (Serves 12–15)', price: 1899 },
    ],
  },
  {
    id: 'red-velvet-cake',
    name: 'Classic Red Velvet Cake',
    category: 'cakes',
    shortDescription: 'Velvety crimson sponge frosted with lightly tangy cream cheese icing.',
    description:
      'Subtle cocoa notes paired with cultured buttermilk and topped with generous swirls of airy mascarpone-style cream cheese frosting and toasted red velvet crumb.',
    ingredients: 'Cream cheese, unsalted butter, cultured buttermilk, cocoa powder, cake flour, vanilla extract.',
    shelfLife: 'Best within 48 hours refrigerated',
    egglessAvailable: true,
    egglessOnly: true,
    featured: true,
    allowCakeMessage: true,
    imageUrl: '/src/assets/images/product_red_velvet_cake_1798702257094.jpg',
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: '500g', label: '500 g (Serves 4–6)', price: 749 },
      { id: '1kg', label: '1 kg (Serves 8–10)', price: 1399 },
      { id: '1.5kg', label: '1.5 kg (Serves 12–15)', price: 1999 },
    ],
  },
  {
    id: 'artisan-pastry-box',
    name: 'Artisan Patisserie Assortment',
    category: 'pastries',
    shortDescription: 'Flaky butter croissant, berry mille-feuille, opera slice & apple puff.',
    description:
      'Hand-laminated morning bakes paired with fresh cream patisserie slices. Ideal for weekend tea tables, office celebrations, or thoughtful doorstep gifting.',
    ingredients: 'Cultured European-style butter, fresh strawberries, roasted pistachios, dark chocolate ganache, flaky puff dough.',
    shelfLife: 'Best enjoyed same day',
    egglessAvailable: true,
    egglessOnly: true,
    featured: true,
    allowCakeMessage: false,
    imageUrl: '/src/assets/images/product_pastry_platter_1798702257342.jpg',
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: 'box-4', label: 'Box of 4 Pastries', price: 460 },
      { id: 'box-6', label: 'Box of 6 Pastries', price: 660 },
      { id: 'box-12', label: 'Celebration Box of 12', price: 1240 },
    ],
  },
  {
    id: 'bakery-cookie-assortment',
    name: 'Signature Butter & Nut Cookies',
    category: 'cookies',
    shortDescription: 'Almond nankhatai, sea-salt dark choco chunk & roasted pistachio cookies.',
    description:
      'Crisp-edged, tender-centered small-batch cookies baked with pure cow butter and toasted nuts. Packed airtight in reusable matte kraft gift tins.',
    ingredients: 'Pure butter, whole almonds, green pistachios, dark chocolate chunks, flaky sea salt, green cardamom.',
    shelfLife: '18 days in airtight tin',
    egglessAvailable: true,
    egglessOnly: true,
    featured: true,
    allowCakeMessage: false,
    imageUrl: '/src/assets/images/product_butter_cookies_1798702257342.jpg',
    noteLine: '100% Pure Veg · Freshly baked tin',
    variants: [
      { id: '250g', label: '250 g Tin (Approx. 10 pcs)', price: 320 },
      { id: '500g', label: '500 g Tin (Approx. 20 pcs)', price: 590 },
      { id: '750g', label: 'Family Jar 750 g', price: 840 },
    ],
  },
  {
    id: 'royal-namkeen-trio',
    name: 'Royal Festive Namkeen Trio',
    category: 'namkeen',
    shortDescription: 'Crispy masala sev bhujia, black-pepper roasted kaju & mini rice chakli.',
    description:
      'Savory tea-time classics crafted without palm oil using freshly ground spices, whole curry leaves, and slow-roasted nuts for a clean, crunchy finish.',
    ingredients: 'Besan, rice flour, whole cashews, cold-pressed groundnut oil, curry leaves, roasted cumin, black pepper.',
    shelfLife: '30 days sealed fresh',
    egglessAvailable: true,
    egglessOnly: true,
    featured: true,
    allowCakeMessage: false,
    imageUrl: '/src/assets/images/product_artisan_namkeen_1798702257503.jpg',
    noteLine: '100% Pure Veg · Freshly packed',
    variants: [
      { id: 'trio-450g', label: 'Trio Pack (3 × 150 g)', price: 420 },
      { id: 'trio-750g', label: 'Festive Trio (3 × 250 g)', price: 680 },
      { id: 'hamper-1.2kg', label: 'Grand Hamper (3 × 400 g)', price: 1020 },
    ],
  },
  {
    id: 'pineapple-gateau',
    name: 'Fresh Pineapple Cream Cake',
    category: 'cakes',
    shortDescription: 'Light vanilla sponge soaked in fruit syrup with caramelized pineapple.',
    description:
      'A nostalgic bakery classic refreshed with lightly sweetened dairy cream and slow-simmered pineapple compote for effortless sliceability.',
    ingredients: 'Vanilla sponge, fresh pineapple compote, whipped dairy cream, toasted almond flakes.',
    shelfLife: 'Best within 48 hours refrigerated',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: true,
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: '500g', label: '500 g', price: 549 },
      { id: '1kg', label: '1 kg', price: 999 },
    ],
  },
  {
    id: 'black-forest-cake',
    name: 'Dark Cherry Black Forest Cake',
    category: 'cakes',
    shortDescription: 'Cocoa sponge layered with sour cherry compote and dark chocolate curls.',
    description:
      'Balanced cocoa sweetness folded into freshly whipped cream and jewel-toned cherry filling finished with delicate chocolate bark.',
    ingredients: 'Dark cocoa, sour cherries, whipped cream, dark chocolate curls, vanilla.',
    shelfLife: 'Best within 48 hours refrigerated',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: true,
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: '500g', label: '500 g', price: 599 },
      { id: '1kg', label: '1 kg', price: 1099 },
    ],
  },
  {
    id: 'butterscotch-pastry',
    name: 'Butterscotch Praline Pastry',
    category: 'pastries',
    shortDescription: 'Layered caramel sponge studded with crunchy hand-crushed cashew praline.',
    description:
      'Rich brown-sugar butterscotch sauce glazed over airy cream layers with house-made golden cashew nougatine.',
    ingredients: 'Caramelized sugar, roasted cashews, butterscotch cream, soft vanilla sponge.',
    shelfLife: 'Best within 24 hours',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: false,
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: 'set-2', label: 'Pack of 2 Slices', price: 190 },
      { id: 'set-4', label: 'Pack of 4 Slices', price: 360 },
    ],
  },
  {
    id: 'chocolate-walnut-brownie',
    name: 'Fudge Walnut Brownie Box',
    category: 'pastries',
    shortDescription: 'Crackly-top dark chocolate squares loaded with toasted Kashmiri walnuts.',
    description:
      'Dense, fudgy center baked low and slow with real dark chocolate and balanced espresso warmth. Reheats beautifully in 15 seconds.',
    ingredients: 'Dark chocolate, Kashmiri walnuts, cultured butter, unrefined sugar, cocoa.',
    shelfLife: '5 days ambient / 10 days chilled',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: false,
    noteLine: '100% Pure Veg · Fresh after order',
    variants: [
      { id: 'box-4', label: 'Box of 4 Squares', price: 380 },
      { id: 'box-6', label: 'Box of 6 Squares', price: 540 },
    ],
  },
  {
    id: 'cardamom-nankhatai',
    name: 'Desi Ghee Cardamom Nankhatai',
    category: 'cookies',
    shortDescription: 'Melt-in-mouth traditional shortbread scented with crushed green elaichi.',
    description:
      'Inspired by Sadhana’s family recipe: roasted gram flour, fine semolina, and aromatic ghee baked until pale gold and wonderfully crumbly.',
    ingredients: 'Pure cow ghee, besan, fine suji, green cardamom, almond slivers.',
    shelfLife: '25 days sealed airtight',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: false,
    noteLine: '100% Pure Veg · Small-batch fresh',
    variants: [
      { id: '300g', label: '300 g Box', price: 290 },
      { id: '600g', label: '600 g Tin', price: 540 },
    ],
  },
  {
    id: 'jeera-ajwain-khari',
    name: 'Jeera & Ajwain Butter Khari',
    category: 'namkeen',
    shortDescription: 'Multi-layered crisp puff biscuits tempered with toasted cumin and carom.',
    description:
      'Light, flaky bakery puffs rolled with real butter and savory Indian spices—made expressly for hot morning and evening chai.',
    ingredients: 'Refined wheat flour, butter, roasted jeera, ajwain seeds, rock salt.',
    shelfLife: '21 days airtight',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: false,
    noteLine: '100% Pure Veg · Freshly baked',
    variants: [
      { id: '250g', label: '250 g Box', price: 185 },
      { id: '500g', label: '500 g Pack', price: 345 },
    ],
  },
  {
    id: 'kaju-badam-chivda',
    name: 'Roasted Kaju Badam Chivda',
    category: 'namkeen',
    shortDescription: 'Crisp flattened poha tossed with roasted nuts, raisins & mild sweet spice.',
    description:
      'Delicate thin poha oven-toasted to crispness and blended with golden raisins, sliced almonds, whole cashews, and fragrant curry leaves.',
    ingredients: 'Thin poha, cashews, almonds, golden raisins, curry leaves, turmeric, mild spices.',
    shelfLife: '30 days sealed fresh',
    egglessAvailable: true,
    egglessOnly: true,
    featured: false,
    allowCakeMessage: false,
    noteLine: '100% Pure Veg · Oven-toasted fresh',
    variants: [
      { id: '250g', label: '250 g Pouch', price: 260 },
      { id: '500g', label: '500 g Tin', price: 490 },
    ],
  },
];

export function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}
