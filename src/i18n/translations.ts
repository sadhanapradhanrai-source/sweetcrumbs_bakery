import type { ProductCategory } from '../../shared/catalog';

export type Language = 'en' | 'hi' | 'as';

export const LANGUAGE_OPTIONS: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'as', label: 'Assamese', nativeLabel: 'অসমীয়া' },
];

export interface LocalizedProductText {
  name: string;
  shortDescription: string;
  noteLine: string;
}

export interface SiteTranslations {
  languageLabel: string;
  installAppBtn: string;
  appInstalledBtn: string;
  shareBtn: string;
  banner: {
    pureVeg: string;
    freshOrder: string;
    freeDeliveryPrefix: string;
    codeLabel: string;
    dismissLabel: string;
  };
  nav: {
    menu: string;
    trackOrder: string;
    ourStory: string;
    admin: string;
    orderAdmin: string;
    bag: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    imageAlt: string;
  };
  commitments: {
    title: string;
    sub: string;
  }[];
  menu: {
    kicker: string;
    heading: string;
    searchPlaceholder: string;
    searchAria: string;
    showingCount: (count: number) => string;
    emptyTitle: string;
    emptySubtitle: string;
    showAll: string;
    pureVegLine: string;
    optionsBtn: string;
    addBtn: string;
    orderNowBtn: string;
    fromPrefix: string;
    dailyOvenHeading: string;
    customizeHint: string;
  };
  categories: Record<'all' | ProductCategory, string>;
  story: {
    kicker: string;
    heading: string;
    paragraph: string;
    dailyBatchesLabel: string;
    dailyBatchesValue: string;
    freeDeliveryLabel: string;
  };
  testimonials: {
    name: string;
    area: string;
    order: string;
    quote: string;
  }[];
  location: {
    kicker: string;
    heading: string;
    addressLabel: string;
    hoursLabel: string;
    hoursValue: string;
    directionsBtn: string;
    openMapBtn: string;
    roadMapNote: string;
  };
  footer: {
    tagline: string;
    rights: string;
    sandboxNote: string;
  };
  toastAdded: (productName: string) => string;
  products: Record<string, LocalizedProductText>;
}

export const TRANSLATIONS: Record<Language, SiteTranslations> = {
  en: {
    languageLabel: 'Language',
    installAppBtn: 'Install App',
    appInstalledBtn: 'App Installed',
    shareBtn: 'Share & PDF',
    banner: {
      pureVeg: '100% Pure Veg',
      freshOrder: 'Freshly made after every order',
      freeDeliveryPrefix: 'Free delivery above',
      codeLabel: 'Code',
      dismissLabel: 'Dismiss delivery banner',
    },
    nav: {
      menu: 'Menu',
      trackOrder: 'Track Order',
      ourStory: 'Our Story',
      admin: 'Admin',
      orderAdmin: 'Order Admin',
      bag: 'Bag',
    },
    hero: {
      kicker: '100% Pure Veg · Freshly Made After Order',
      title: 'Cakes, pastries, cookies & namkeen delivered home.',
      subtitle:
        'Every cake, pastry, cookie tin, and namkeen pack is strictly pure vegetarian and freshly prepared only after your order is placed—never pre-stored.',
      primaryCta: 'Order Fresh Now',
      secondaryCta: 'Track Your Order',
      imageAlt:
        'Spread of chocolate truffle cake, flaky pastries, butter cookies, and golden namkeen from SWEET CRUMBS BY SADHANA',
    },
    commitments: [
      { title: '100% Pure Veg', sub: 'Strictly vegetarian kitchen & eggless bakes' },
      { title: 'Fresh After Order', sub: 'No stale stock, prepared only on order' },
      { title: 'Secure Payment', sub: 'UPI QR, Card, Net Banking & COD' },
      { title: 'Hygienic & Tracked', sub: 'Sealed fresh with live delivery updates' },
    ],
    menu: {
      kicker: 'All Products Are 100% Pure Veg · Freshly Prepared After Order',
      heading: 'Menu & Bestsellers',
      searchPlaceholder: 'Search cakes, cookies, namkeen…',
      searchAria: 'Search bakery menu',
      showingCount: (count) => `Showing ${count} items`,
      emptyTitle: 'No items match your search',
      emptySubtitle: 'Try another keyword or clear your active filters.',
      showAll: 'Show All Items',
      pureVegLine: '100% Pure Veg · Freshly made after order',
      optionsBtn: 'Options',
      addBtn: 'Add',
      orderNowBtn: 'Order Now',
      fromPrefix: 'From',
      dailyOvenHeading: 'More From the Daily Oven',
      customizeHint: 'Click any item to customize size',
    },
    categories: {
      all: 'All',
      cakes: 'Cakes',
      pastries: 'Pastries',
      cookies: 'Cookies',
      namkeen: 'Namkeen',
    },
    story: {
      kicker: 'Our Kitchen Ethos',
      heading: 'Baked in small batches by Sadhana’s kitchen.',
      paragraph:
        'SWEET CRUMBS BY SADHANA is a 100% pure vegetarian home-style bakery with one promise: every cake, pastry, cookie tin, and namkeen pack is prepared fresh only after your order is confirmed. We use pure dairy butter, honest chocolate, and freshly ground spices—with zero pre-made stock and zero shortcuts.',
      dailyBatchesLabel: 'Daily Fresh Batches',
      dailyBatchesValue: '8 AM – 9 PM',
      freeDeliveryLabel: 'Free Delivery Above',
    },
    testimonials: [
      {
        name: 'Meera Kulkarni',
        area: 'Civil Lines',
        order: 'Belgian Chocolate Truffle Cake (1 kg)',
        quote:
          'Ordered for my mother’s birthday with an eggless sponge. The ganache was balanced and rich, and the cake arrived chilled right inside our evening slot.',
      },
      {
        name: 'Rajeshwar Singh',
        area: 'Vaishali Nagar',
        order: 'Royal Festive Namkeen Trio & Cookies',
        quote:
          'Finally a bakery whose namkeen tastes as clean and crisp as their cakes. Zero excess oil and packed neatly enough to gift straight away.',
      },
      {
        name: 'Neha Agarwal',
        area: 'Malviya Nagar',
        order: 'Artisan Patisserie Assortment',
        quote:
          'Used the tracking page to follow my pastry box from baking to doorstep delivery. The croissants stayed flaky and fresh.',
      },
    ],
    location: {
      kicker: 'Location & Road Map',
      heading: 'Find Sweet Crumbs By Sadhana',
      addressLabel: 'Bakery Address',
      hoursLabel: 'Open Daily',
      hoursValue: '8:00 AM – 9:00 PM',
      directionsBtn: 'Directions by Road',
      openMapBtn: 'Open Google Map',
      roadMapNote: 'Interactive Google Road Map — zoom or drag to view connecting roads',
    },
    footer: {
      tagline:
        'Fresh 100% pure veg cakes, pastries, artisan cookies, and crisp Indian namkeen delivered to your doorstep every day from 8:00 AM to 9:00 PM.',
      rights: 'All rights reserved.',
      sandboxNote: 'Payments run in demo sandbox mode for safe previewing.',
    },
    toastAdded: (name) => `Added ${name} to bag`,
    products: {
      'belgian-truffle-cake': {
        name: 'Belgian Chocolate Truffle Cake',
        shortDescription: 'Silky dark ganache layered over moist Dutch-process cocoa sponge.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'red-velvet-cake': {
        name: 'Classic Red Velvet Cake',
        shortDescription: 'Velvety crimson sponge frosted with lightly tangy cream cheese icing.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'artisan-pastry-box': {
        name: 'Artisan Patisserie Assortment',
        shortDescription: 'Flaky butter croissant, berry mille-feuille, opera slice & apple puff.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'bakery-cookie-assortment': {
        name: 'Signature Butter & Nut Cookies',
        shortDescription: 'Almond nankhatai, sea-salt dark choco chunk & roasted pistachio cookies.',
        noteLine: '100% Pure Veg · Freshly baked tin',
      },
      'royal-namkeen-trio': {
        name: 'Royal Festive Namkeen Trio',
        shortDescription: 'Crispy masala sev bhujia, black-pepper roasted kaju & mini rice chakli.',
        noteLine: '100% Pure Veg · Freshly packed',
      },
      'pineapple-gateau': {
        name: 'Fresh Pineapple Cream Cake',
        shortDescription: 'Light vanilla sponge soaked in fruit syrup with caramelized pineapple.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'black-forest-cake': {
        name: 'Dark Cherry Black Forest Cake',
        shortDescription: 'Cocoa sponge layered with sour cherry compote and dark chocolate curls.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'butterscotch-pastry': {
        name: 'Butterscotch Praline Pastry',
        shortDescription: 'Layered caramel sponge studded with crunchy hand-crushed cashew praline.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'chocolate-walnut-brownie': {
        name: 'Fudge Walnut Brownie Box',
        shortDescription: 'Crackly-top dark chocolate squares loaded with toasted Kashmiri walnuts.',
        noteLine: '100% Pure Veg · Fresh after order',
      },
      'cardamom-nankhatai': {
        name: 'Desi Ghee Cardamom Nankhatai',
        shortDescription: 'Melt-in-mouth traditional shortbread scented with crushed green elaichi.',
        noteLine: '100% Pure Veg · Small-batch fresh',
      },
      'jeera-ajwain-khari': {
        name: 'Jeera & Ajwain Butter Khari',
        shortDescription: 'Multi-layered crisp puff biscuits tempered with toasted cumin and carom.',
        noteLine: '100% Pure Veg · Freshly baked',
      },
      'kaju-badam-chivda': {
        name: 'Roasted Kaju Badam Chivda',
        shortDescription: 'Crisp flattened poha tossed with roasted nuts, raisins & mild sweet spice.',
        noteLine: '100% Pure Veg · Oven-toasted fresh',
      },
    },
  },

  hi: {
    languageLabel: 'भाषा',
    installAppBtn: 'ऐप इंस्टॉल करें',
    appInstalledBtn: 'ऐप इंस्टॉल है',
    shareBtn: 'शेयर व PDF',
    banner: {
      pureVeg: '100% शुद्ध शाकाहारी',
      freshOrder: 'हर ऑर्डर के बाद ताज़ा तैयार',
      freeDeliveryPrefix: 'मुफ्त होम डिलीवरी',
      codeLabel: 'कोड',
      dismissLabel: 'बैनर बंद करें',
    },
    nav: {
      menu: 'मेनू',
      trackOrder: 'ऑर्डर ट्रैक करें',
      ourStory: 'हमारी कहानी',
      admin: 'एडमिन',
      orderAdmin: 'ऑर्डर एडमिन',
      bag: 'बैग',
    },
    hero: {
      kicker: '100% शुद्ध शाकाहारी · ऑर्डर के बाद ताज़ा तैयार',
      title: 'केक, पेस्ट्री, कुकीज़ और नमकीन अब सीधे घर पर।',
      subtitle:
        'हमारा हर केक, पेस्ट्री, कुकीज़ टिन और नमकीन पैक पूरी तरह शुद्ध शाकाहारी है और केवल आपके ऑर्डर के बाद ही ताज़ा बनाया जाता है।',
      primaryCta: 'अभी ताज़ा ऑर्डर करें',
      secondaryCta: 'ऑर्डर ट्रैक करें',
      imageAlt: 'SWEET CRUMBS BY SADHANA के ताज़ा चॉकलेट केक, पेस्ट्री, कुकीज़ और नमकीन',
    },
    commitments: [
      { title: '100% शुद्ध शाकाहारी', sub: 'पूरी तरह एगलेस और वेज किचन' },
      { title: 'ऑर्डर के बाद ताज़ा', sub: 'कोई पुराना स्टॉक नहीं, हर बार नया बैच' },
      { title: 'सुरक्षित पेमेंट', sub: 'UPI QR, कार्ड, नेट बैंकिंग और COD' },
      { title: 'स्वच्छ व लाइव ट्रैकिंग', sub: 'सुरक्षित पैकिंग और डिलीवरी अपडेट' },
    ],
    menu: {
      kicker: 'सभी उत्पाद 100% शुद्ध शाकाहारी · ऑर्डर के बाद ताज़ा तैयार',
      heading: 'मेनू और बेस्टसेलर्स',
      searchPlaceholder: 'केक, कुकीज़, नमकीन खोजें…',
      searchAria: 'बेकरी मेनू खोजें',
      showingCount: (count) => `कुल ${count} आइटम`,
      emptyTitle: 'आपकी खोज से कोई आइटम नहीं मिला',
      emptySubtitle: 'कृपया दूसरा शब्द खोजें या फ़िल्टर हटाएँ।',
      showAll: 'सभी आइटम देखें',
      pureVegLine: '100% शुद्ध शाकाहारी · ऑर्डर के बाद ताज़ा तैयार',
      optionsBtn: 'विकल्प',
      addBtn: 'जोड़ें',
      orderNowBtn: 'ऑर्डर करें',
      fromPrefix: 'शुरू',
      dailyOvenHeading: 'रोज़ के ताज़ा ओवन से और भी',
      customizeHint: 'साइज़ चुनने के लिए किसी भी आइटम पर क्लिक करें',
    },
    categories: {
      all: 'सभी',
      cakes: 'केक',
      pastries: 'पेस्ट्री',
      cookies: 'कुकीज़',
      namkeen: 'नमकीन',
    },
    story: {
      kicker: 'हमारी रसोई का वादा',
      heading: 'साधना की रसोई से छोटे बैच में ताज़ा बेक।',
      paragraph:
        'SWEET CRUMBS BY SADHANA एक 100% शुद्ध शाकाहारी होम-स्टाइल बेकरी है। हमारा एक ही वादा है: हर केक, पेस्ट्री, कुकीज़ और नमकीन आपके ऑर्डर कन्फर्म होने के बाद ही शुद्ध मक्खन, असली चॉकलेट और ताज़े मसालों से बनाया जाता है।',
      dailyBatchesLabel: 'ताज़ा बैच का समय',
      dailyBatchesValue: 'सुबह 8 – रात 9',
      freeDeliveryLabel: 'मुफ्त डिलीवरी इससे ऊपर',
    },
    testimonials: [
      {
        name: 'मीरा कुलकर्णी',
        area: 'सिविल लाइन्स',
        order: 'बेल्जियन चॉकलेट ट्रफल केक (1 kg)',
        quote:
          'माँ के जन्मदिन के लिए एगलेस केक मँगवाया था। स्वाद बहुत लाजवाब था और केक बिल्कुल ठंडा व ताज़ा समय पर घर पहुँच गया।',
      },
      {
        name: 'राजेश्वर सिंह',
        area: 'वैशाली नगर',
        order: 'रॉयल फेस्टिव नमकीन ट्रायो और कुकीज़',
        quote:
          'आख़िरकार एक ऐसी बेकरी जिसका नमकीन भी केक जितना ताज़ा और कुरकुरा है। बिल्कुल कम तेल और गिफ्ट पैकिंग में।',
      },
      {
        name: 'नेहा अग्रवाल',
        area: 'मालवीय नगर',
        order: 'आर्टिसन पेस्ट्री बॉक्स',
        quote:
          'लाइव ऑर्डर ट्रैकिंग से बेकिंग से डिलीवरी तक सब कुछ देखा। क्रोइसैन और पेस्ट्री बिल्कुल ताज़ा मिलीं।',
      },
    ],
    location: {
      kicker: 'पता और रोड मैप',
      heading: 'Sweet Crumbs By Sadhana का पता',
      addressLabel: 'बेकरी का पूरा पता',
      hoursLabel: 'प्रतिदिन खुला',
      hoursValue: 'सुबह 8:00 – रात 9:00',
      directionsBtn: 'सड़क मार्ग से रास्ता देखें',
      openMapBtn: 'Google Map में खोलें',
      roadMapNote: 'रोड के साथ Google Map — सड़कें देखने के लिए ज़ूम या ड्रैग करें',
    },
    footer: {
      tagline:
        'ताज़ा 100% शुद्ध शाकाहारी केक, पेस्ट्री, कुकीज़ और कुरकुरा भारतीय नमकीन रोज़ सुबह 8:00 बजे से रात 9:00 बजे तक आपके घर पर।',
      rights: 'सर्वाधिकार सुरक्षित।',
      sandboxNote: 'सुरक्षित प्रीव्यू के लिए पेमेंट डेमो सैंडबॉक्स मोड में हैं।',
    },
    toastAdded: (name) => `${name} बैग में जोड़ा गया`,
    products: {
      'belgian-truffle-cake': {
        name: 'बेल्जियन चॉकलेट ट्रफल केक',
        shortDescription: 'नरम डार्क कोको स्पंज पर सिल्की डार्क चॉकलेट गनाश की परतें।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'red-velvet-cake': {
        name: 'क्लासिक रेड वेलवेट केक',
        shortDescription: 'मुलायम लाल वेलवेट स्पंज और हल्की टैंगी क्रीम चीज़ फ्रॉस्टिंग।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'artisan-pastry-box': {
        name: 'आर्टिसन पेस्ट्री असॉर्टमेंट',
        shortDescription: 'क्रिस्पी बटर क्रोइसैन, बेरी पेस्ट्री, ओपेरा स्लाइस और एप्पल पफ।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'bakery-cookie-assortment': {
        name: 'सिग्नेचर बटर और नट कुकीज़',
        shortDescription: 'बादाम नानखटाई, डार्क चोको चंक और भुने पिस्ता की कुकीज़।',
        noteLine: '100% शुद्ध शाकाहारी · ताज़ा टिन पैक',
      },
      'royal-namkeen-trio': {
        name: 'रॉयल फेस्टिव नमकीन ट्रायो',
        shortDescription: 'कुरकुरा मसाला सेव भुजिया, काली मिर्च भुना काजू और मिनी चकली।',
        noteLine: '100% शुद्ध शाकाहारी · ताज़ा पैक',
      },
      'pineapple-gateau': {
        name: 'ताज़ा पाइनएप्पल क्रीम केक',
        shortDescription: 'हल्का वनीला स्पंज और कैरेमलाइज्ड अनानास व ताज़ी क्रीम।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'black-forest-cake': {
        name: 'डार्क चेरी ब्लैक फॉरेस्ट केक',
        shortDescription: 'कोको स्पंज के साथ चेरी कॉम्पोट और डार्क चॉकलेट कर्ल्स।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'butterscotch-pastry': {
        name: 'बटरस्कॉच प्रालीन पेस्ट्री',
        shortDescription: 'कैरेमल स्पंज के साथ कुरकुरी काजू प्रालीन और बटरस्कॉच क्रीम।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'chocolate-walnut-brownie': {
        name: 'फज वॉलनट ब्राउनी बॉक्स',
        shortDescription: 'कश्मीरी अखरोट से भरपूर गाढ़ी और फजी डार्क चॉकलेट ब्राउनी।',
        noteLine: '100% शुद्ध शाकाहारी · ऑर्डर पर ताज़ा',
      },
      'cardamom-nankhatai': {
        name: 'देसी घी इलायची नानखटाई',
        shortDescription: 'मुँह में घुल जाने वाली हरी इलायची की खुशबूदार पारंपरिक नानखटाई।',
        noteLine: '100% शुद्ध शाकाहारी · छोटा ताज़ा बैच',
      },
      'jeera-ajwain-khari': {
        name: 'जीरा और अजवाइन बटर खारी',
        shortDescription: 'चाय के लिए भुने जीरे और अजवाइन वाली परतदार कुरकुरी खारी।',
        noteLine: '100% शुद्ध शाकाहारी · ताज़ा बेक',
      },
      'kaju-badam-chivda': {
        name: 'रोस्टेड काजू बादाम चिवड़ा',
        shortDescription: 'भुने काजू, बादाम, किशमिश और हल्के मसालों वाला ओवन-टोस्टेड चिवड़ा।',
        noteLine: '100% शुद्ध शाकाहारी · कम तेल, ताज़ा',
      },
    },
  },

  as: {
    languageLabel: 'ভাষা',
    installAppBtn: 'এপ ইনষ্টল কৰক',
    appInstalledBtn: 'এপ ইনষ্টল আছে',
    shareBtn: 'শ্বেয়াৰ ও PDF',
    banner: {
      pureVeg: '১০০% বিশুদ্ধ নিৰামিষ',
      freshOrder: 'প্ৰতিটো অৰ্ডাৰৰ পাছত সতেজকৈ প্ৰস্তুত',
      freeDeliveryPrefix: 'বিনামূলীয়া হোম ডেলিভাৰী',
      codeLabel: 'ক’ড',
      dismissLabel: 'বেনাৰ বন্ধ কৰক',
    },
    nav: {
      menu: 'মেনু',
      trackOrder: 'অৰ্ডাৰ ট্ৰেক কৰক',
      ourStory: 'আমাৰ কাহিনী',
      admin: 'এডমিন',
      orderAdmin: 'অৰ্ডাৰ এডমিন',
      bag: 'বেগ',
    },
    hero: {
      kicker: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰৰ পাছত সতেজকৈ প্ৰস্তুত',
      title: 'কেক, পেষ্ট্ৰি, কুকিজ আৰু নমকীন এতিয়া পোনপটীয়াকৈ ঘৰতে।',
      subtitle:
        'আমাৰ প্ৰতিটো কেক, পেষ্ট্ৰি, কুকিজ টিন আৰু নমকীন পেকেট সম্পূৰ্ণ বিশুদ্ধ নিৰামিষ আৰু কেৱল আপোনাৰ অৰ্ডাৰ পোৱাৰ পাছতহে সতেজকৈ প্ৰস্তুত কৰা হয়।',
      primaryCta: 'এতিয়াই সতেজ অৰ্ডাৰ কৰক',
      secondaryCta: 'অৰ্ডাৰ ট্ৰেক কৰক',
      imageAlt: 'SWEET CRUMBS BY SADHANA ৰ সতেজ চকলেট কেক, পেষ্ট্ৰি, কুকিজ আৰু নমকীন',
    },
    commitments: [
      { title: '১০০% বিশুদ্ধ নিৰামিষ', sub: 'সম্পূৰ্ণ এগলেছ আৰু নিৰামিষ পাকঘৰ' },
      { title: 'অৰ্ডাৰৰ পাছত সতেজ', sub: 'কোনো পুৰণি ষ্টক নাই, অৰ্ডাৰতে প্ৰস্তুত' },
      { title: 'সুৰক্ষিত পেমেন্ট', sub: 'UPI QR, কাৰ্ড, নেট বেংকিং আৰু COD' },
      { title: 'স্বাস্থ্যসন্মত আৰু ট্ৰেকিং', sub: 'সুৰক্ষিত পেকিং আৰু লাইভ ডেলিভাৰী আপডেট' },
    ],
    menu: {
      kicker: 'সকলো সামগ্ৰী ১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰৰ পাছত সতেজকৈ প্ৰস্তুত',
      heading: 'মেনু আৰু বেষ্টচেলাৰ',
      searchPlaceholder: 'কেক, কুকিজ, নমকীন বিচাৰক…',
      searchAria: 'বেকাৰী মেনু বিচাৰক',
      showingCount: (count) => `মুঠ ${count} টা সামগ্ৰী`,
      emptyTitle: 'আপোনাৰ সন্ধানৰ সৈতে কোনো সামগ্ৰী পোৱা নগ’ল',
      emptySubtitle: 'অনুগ্ৰহ কৰি অন্য শব্দৰে চেষ্টা কৰক বা ফিল্টাৰ আঁতৰাওক।',
      showAll: 'সকলো সামগ্ৰী চাওক',
      pureVegLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰৰ পাছত সতেজকৈ প্ৰস্তুত',
      optionsBtn: 'বিকল্প',
      addBtn: 'যোগ কৰক',
      orderNowBtn: 'অৰ্ডাৰ কৰক',
      fromPrefix: 'আৰম্ভ',
      dailyOvenHeading: 'প্ৰতিদিনৰ সতেজ অভেনৰ পৰা অধিক',
      customizeHint: 'আকাৰ বাছনি কৰিবলৈ যিকোনো সামগ্ৰীত ক্লিক কৰক',
    },
    categories: {
      all: 'সকলো',
      cakes: 'কেক',
      pastries: 'পেষ্ট্ৰি',
      cookies: 'কুকিজ',
      namkeen: 'নমকীন',
    },
    story: {
      kicker: 'আমাৰ পাকঘৰৰ প্ৰতিশ্ৰুতি',
      heading: 'সাধনাৰ পাকঘৰৰ পৰা সৰু বেচত সতেজকৈ বেক কৰা।',
      paragraph:
        'SWEET CRUMBS BY SADHANA হৈছে ১০০% বিশুদ্ধ নিৰামিষ হোম-ষ্টাইল বেকাৰী। আমাৰ এটাই প্ৰতিশ্ৰুতি: প্ৰতিটো কেক, পেষ্ট্ৰি, কুকিজ আৰু নমকীন আপোনাৰ অৰ্ডাৰ নিশ্চিত হোৱাৰ পাছতহে বিশুদ্ধ মাখন, উৎকৃষ্ট চকলেট আৰু সতেজ মছলাৰে প্ৰস্তুত কৰা হয়।',
      dailyBatchesLabel: 'সতেজ বেচৰ সময়',
      dailyBatchesValue: 'পুৱা ৮ – ৰাতি ৯',
      freeDeliveryLabel: 'বিনামূলীয়া ডেলিভাৰী ইয়াৰ ওপৰত',
    },
    testimonials: [
      {
        name: 'মীৰা কুলকৰ্ণী',
        area: 'চিভিল লাইনছ',
        order: 'বেলজিয়ান চকলেট ট্ৰাফল কেক (1 kg)',
        quote:
          'মাৰ জন্মদিনৰ বাবে এগলেছ কেক অৰ্ডাৰ কৰিছিলোঁ। সোৱাদ অসাধাৰণ আছিল আৰু কেকটো নিৰ্দিষ্ট সময়ত ঠাণ্ডা আৰু সতেজকৈ ঘৰ পালেহি।',
      },
      {
        name: 'ৰাজেশ্বৰ সিং',
        area: 'বৈশালী নগৰ',
        order: 'ৰয়েল ফেষ্টিভ নমকীন ট্ৰায়ো আৰু কুকিজ',
        quote:
          'শেষত এনে এখন বেকাৰী পালোঁ যাৰ নমকীনো কেকৰ দৰেই সতেজ আৰু কুৰকুৰীয়া। তেল একেবাৰে কম আৰু উপহাৰ দিয়াৰ বাবে ধুনীয়াকৈ পেক কৰা।',
      },
      {
        name: 'নেহা আগৰৱালা',
        area: 'মালৱীয় নগৰ',
        order: 'আৰ্টিছান পেষ্ট্ৰি বক্স',
        quote:
          'লাইভ অৰ্ডাৰ ট্ৰেকিং পেজৰ জৰিয়তে বেকিঙৰ পৰা ডেলিভাৰীলৈ সকলো চাব পাৰিলোঁ। ক্ৰোৱাছাঁ আৰু পেষ্ট্ৰি একেবাৰে সতেজ আছিল।',
      },
    ],
    location: {
      kicker: 'ঠিকনা আৰু ৰোড মেপ',
      heading: 'Sweet Crumbs By Sadhana ৰ ঠিকনা',
      addressLabel: 'বেকাৰীৰ সম্পূৰ্ণ ঠিকনা',
      hoursLabel: 'প্ৰতিদিনে খোলা',
      hoursValue: 'পুৱা ৮:০০ – ৰাতি ৯:০০',
      directionsBtn: 'পথ নিৰ্দেশনা (Road)',
      openMapBtn: 'Google Map ত খোলক',
      roadMapNote: 'পথসহ Google Map — ৰাস্তা চাবলৈ জুম বা ড্ৰেগ কৰক',
    },
    footer: {
      tagline:
        'সতেজ ১০০% বিশুদ্ধ নিৰামিষ কেক, পেষ্ট্ৰি, কুকিজ আৰু কুৰকুৰীয়া ভাৰতীয় নমকীন প্ৰতিদিনে পুৱা ৮:০০ বজাৰ পৰা ৰাতি ৯:০০ বজালৈ আপোনাৰ দুৱাৰমুখত।',
      rights: 'সৰ্বস্বত্ব সংৰক্ষিত।',
      sandboxNote: 'সুৰক্ষিত প্ৰিভিউৰ বাবে পেমেন্ট ডেমো ছেণ্ডবক্স মোডত আছে।',
    },
    toastAdded: (name) => `${name} বেগত যোগ কৰা হ’ল`,
    products: {
      'belgian-truffle-cake': {
        name: 'বেলজিয়ান চকলেট ট্ৰাফল কেক',
        shortDescription: 'কোমল ডাৰ্ক ক’ক’ স্পঞ্জৰ ওপৰত চিল্কি ডাৰ্ক চকলেট গানাশ্বৰ তৰপ।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'red-velvet-cake': {
        name: 'ক্লাছিক ৰেড ভেলভেট কেক',
        shortDescription: 'কোমল ৰঙা ভেলভেট স্পঞ্জ আৰু ক্ৰীম চীজ ফ্ৰষ্টিঙৰ সুন্দৰ সমাহাৰ।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'artisan-pastry-box': {
        name: 'আৰ্টিছান পেষ্ট্ৰি এছৰ্টমেন্ট',
        shortDescription: 'কুৰকুৰীয়া বাটাৰ ক্ৰোৱাছাঁ, বেৰী পেষ্ট্ৰি, অপেৰা শ্লাইচ আৰু এপল পাফ।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'bakery-cookie-assortment': {
        name: 'চিগনেচাৰ বাটাৰ আৰু নাট কুকিজ',
        shortDescription: 'বাদাম নানখটাই, ডাৰ্ক চকো চাংক আৰু ভজা পিষ্টা কুকিজৰ সংগ্ৰহ।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · সতেজ টিন পেক',
      },
      'royal-namkeen-trio': {
        name: 'ৰয়েল ফেষ্টিভ নমকীন ট্ৰায়ো',
        shortDescription: 'কুৰকুৰীয়া মছলা সেৱ ভুজিয়া, জালুকীয়া ভজা কাজু আৰু মিনি চকলি।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · সতেজকৈ পেক কৰা',
      },
      'pineapple-gateau': {
        name: 'সতেজ আনাৰস ক্ৰীম কেক',
        shortDescription: 'পাতল ভেনিলা স্পঞ্জ আৰু কেৰামেলাইজড আনাৰসৰ সৈতে সতেজ ক্ৰীম।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'black-forest-cake': {
        name: 'ডাৰ্ক চেৰী ব্লেক ফৰেষ্ট কেক',
        shortDescription: 'ক’ক’ স্পঞ্জৰ লগত চেৰী কম্পোট আৰু ডাৰ্ক চকলেট কাৰ্লছ।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'butterscotch-pastry': {
        name: 'বাটাৰস্কচ প্ৰালিন পেষ্ট্ৰি',
        shortDescription: 'কেৰামেল স্পঞ্জৰ সৈতে কুৰকুৰীয়া কাজু প্ৰালিন আৰু বাটাৰস্কচ ক্ৰীম।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'chocolate-walnut-brownie': {
        name: 'ফাজ আখৰোট ব্ৰাউনি বক্স',
        shortDescription: 'কাশ্মীৰী আখৰোটেৰে ভৰপূৰ ঘন আৰু কোমল ডাৰ্ক চকলেট ব্ৰাউনি।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · অৰ্ডাৰত সতেজ',
      },
      'cardamom-nankhatai': {
        name: 'দেশী ঘিউ ইলাচি নানখটাই',
        shortDescription: 'মুখত গলি যোৱা সেউজীয়া ইলাচিৰ সুগন্ধযুক্ত পৰম্পৰাগত নানখটাই।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · সৰু সতেজ বেচ',
      },
      'jeera-ajwain-khari': {
        name: 'জীৰা আৰু আজৱাইন বাটাৰ খাৰী',
        shortDescription: 'চাহৰ লগত খাবলৈ ভজা জীৰা আৰু আজৱাইনেৰে তৈয়াৰী কুৰকুৰীয়া খাৰী।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · সতেজকৈ বেক কৰা',
      },
      'kaju-badam-chivda': {
        name: 'ৰোষ্টেড কাজু বাদাম চিভৰা',
        shortDescription: 'ভজা কাজু, বাদাম, কিছমিছ আৰু লঘু মছলাৰে তৈয়াৰী অভেন-টোষ্টেড চিভৰা।',
        noteLine: '১০০% বিশুদ্ধ নিৰামিষ · কম তেল, সতেজ',
      },
    },
  },
};
