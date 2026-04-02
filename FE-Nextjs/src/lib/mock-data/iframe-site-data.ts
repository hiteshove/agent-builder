import {
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Truck,
  type LucideIcon,
} from 'lucide-react';

export interface FaqEntry {
  keywords: string[];
  question: string;
  answer: string;
  topSellerCategory?: string;
}

export interface TopSellerProduct {
  name: string;
  price: string;
  brand: string;
  partNumber: string;
  condition: string;
  warranty: string;
  url: string;
  imageUrl?: string;
}

export interface WebsiteFeature {
  icon: LucideIcon;
  label: string;
}

export interface WebsiteInfo {
  url: string;
  name: string;
  title: string;
  description: string;
  features: WebsiteFeature[];
}

export interface WebsiteConfig {
  faqDatabase: FaqEntry[];
  topSellersDb: Record<string, TopSellerProduct[]>;
  categoryUrls: Record<string, { label: string; url: string }>;
  websiteInfo: WebsiteInfo;
  exampleQuestions: string[];
  fallbackResponse: string;
}

const BUY_AUTO_PARTS_CATEGORY_URLS: Record<string, { label: string; url: string }> = {
  turbocharger: { label: 'Turbochargers', url: 'https://www.buyautoparts.com/autoparts/turbocharger' },
  ac: { label: 'A/C Compressors', url: 'https://www.buyautoparts.com/autoparts/a-c-compressor' },
  steering: { label: 'Rack & Pinion / Steering', url: 'https://www.buyautoparts.com/autoparts/rack-and-pinion' },
  suspension: { label: 'Shock Absorbers / Suspension', url: 'https://www.buyautoparts.com/autoparts/shock-absorber' },
  driveline: { label: 'Drive Axle Kits', url: 'https://www.buyautoparts.com/autoparts/drive-axle-kit' },
};

const BUY_AUTO_PARTS_TOP_SELLERS: Record<string, TopSellerProduct[]> = {
  turbocharger: [
    {
      name: 'New Stigan Premium Turbocharger with New Electronic Actuator',
      price: '$739.10',
      brand: 'Stigan',
      partNumber: '847-1654',
      condition: 'New',
      warranty: '2-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/40-39149-SE',
    },
    {
      name: 'New Stigan Premium Turbocharger with New Electronic Actuator',
      price: '$855.10',
      brand: 'Stigan',
      partNumber: '847-1656',
      condition: 'New',
      warranty: '2-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/40-39146-SE',
    },
    {
      name: 'BuyAutoParts New Turbocharger with New Electronic Actuator',
      price: '$1,485.98',
      brand: 'BuyAutoParts',
      partNumber: '40-31404AE',
      condition: 'New',
      warranty: '1-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/40-31404-AE',
    },
  ],
  ac: [
    {
      name: 'New BuyAutoParts AC Compressor w/ Clutch',
      price: '$310.98',
      brand: 'BuyAutoParts',
      partNumber: '60-03622NA',
      condition: 'New',
      warranty: '1-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/60-03622-NA',
    },
    {
      name: 'New BuyAutoParts AC Compressor w/ Clutch',
      price: '$244.98',
      brand: 'BuyAutoParts',
      partNumber: '60-03149NA',
      condition: 'New',
      warranty: '1-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/60-03149-NA',
    },
    {
      name: 'New BuyAutoParts AC Compressor w/ Clutch',
      price: '$239.98',
      brand: 'BuyAutoParts',
      partNumber: '60-03315NA',
      condition: 'New',
      warranty: '1-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/60-03315-NA',
    },
  ],
  steering: [
    {
      name: 'Remanufactured Rack and Pinion',
      price: '$1,549.00',
      brand: 'BuyAutoParts',
      partNumber: '80-30104R',
      condition: 'Remanufactured',
      warranty: '3-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/80-30104_r',
    },
    {
      name: 'Duralo Premium Remanufactured Electric Power Steering Rack',
      price: '$1,599.98',
      brand: 'Duralo',
      partNumber: '847-0169',
      condition: 'Remanufactured',
      warranty: 'FREE Lifetime Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/80-30104_de',
    },
    {
      name: 'BuyAutoParts New Rack and Pinion',
      price: '$253.10',
      brand: 'BuyAutoParts',
      partNumber: '80-70087AN',
      condition: 'New',
      warranty: 'FREE Lifetime Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/80-70087_an',
    },
  ],
  suspension: [
    {
      name: 'BuyAutoParts New Shock Absorber',
      price: '$372.41',
      brand: 'BuyAutoParts',
      partNumber: '75-03103AN',
      condition: 'New',
      warranty: '1-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/75-03103-AN',
    },
    {
      name: 'Arnott Industries New Shock Absorber',
      price: '$409.59',
      brand: 'Arnott Industries',
      partNumber: 'AS-3066',
      condition: 'New',
      warranty: '2-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/75-03103-AI',
    },
    {
      name: 'Arnott Industries New Shock Absorber',
      price: '$694.69',
      brand: 'Arnott Industries',
      partNumber: 'AS-2888',
      condition: 'New',
      warranty: '2-Year Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/75-01116-AI',
    },
  ],
  driveline: [
    {
      name: 'Pair of Drive Axles / CV Axle Assemblies',
      price: '$274.41',
      brand: 'BuyAutoParts',
      partNumber: '90-920232D',
      condition: 'New',
      warranty: 'FREE Lifetime Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/90-92023-2D',
    },
    {
      name: 'Pair of Drive Axles / CV Axle Assemblies',
      price: '$199.98',
      brand: 'BuyAutoParts',
      partNumber: '90-918202D',
      condition: 'New',
      warranty: 'FREE Lifetime Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/90-91820-2D',
    },
    {
      name: 'Pair of Drive Axles / CV Axle Assemblies',
      price: '$173.41',
      brand: 'BuyAutoParts',
      partNumber: '90-916052D',
      condition: 'New',
      warranty: 'FREE Lifetime Unlimited Mileage',
      url: 'https://www.buyautoparts.com/buynow/90-91605-2D',
    },
  ],
};

const BUY_AUTO_PARTS_FAQ: FaqEntry[] = [
  {
    keywords: ['guaranteed', 'exact', 'fit', 'fitment', 'guarantee'],
    question: "How does the 'Guaranteed Exact Fit' promise work?",
    answer:
      "Every part sold on BuyAutoParts.com is guaranteed to fit your vehicle exactly as the original equipment did. Simply use our vehicle selector to enter your Year, Make, and Model, and we'll ensure the part is an exact match. If it doesn't fit, we'll make it right - no questions asked.",
  },
  {
    keywords: ['core', 'deposit', 'refund', 'old part', 'return core'],
    question: 'What is a core deposit and how do I get my refund?',
    answer:
      'A core deposit is a temporary charge added at checkout for certain rebuilt parts. It covers the cost of the old part (the "core") that gets remanufactured. Once you ship your old defective part back to us within **90 days**, we\'ll refund the full core deposit. Refunds typically process within **3-8 business days** after we receive it. Ship cores to: 1261 Aviation Blvd, Suite 100, Hebron, KY 41048.',
  },
  {
    keywords: ['free', 'shipping', 'ship', 'delivery', 'ground'],
    question: 'Do you offer free shipping?',
    answer:
      'Yes! We offer **free UPS Ground shipping** on all orders over **$99** within the contiguous United States. Most orders ship the **same day** if placed before **7:30 PM EST**. Ground shipping typically takes **1-5 business days** depending on your location.',
  },
  {
    keywords: ['overnight', 'next day', 'express', 'fast', 'expedited', 'rush'],
    question: 'Do you offer overnight or expedited shipping?',
    answer:
      'Absolutely! We offer **Next Day Air** and **Overnight shipping** options for every part we sell. You can select your preferred shipping speed at checkout. These options are available for an additional fee and ensure you get your parts as quickly as possible.',
  },
  {
    keywords: ['international', 'worldwide', 'outside', 'country', 'global', 'abroad'],
    question: 'Do you ship internationally?',
    answer:
      'Yes, BuyAutoParts.com ships to almost every country worldwide. International shipping rates and delivery times vary by destination. You can see the available shipping options and costs for your country during checkout.',
  },
  {
    keywords: ['return', 'refund', 'send back', 'exchange', 'return policy'],
    question: 'What is your return policy?',
    answer:
      'We offer a **60-day Easy Return** policy. You can return any part within 60 days of purchase, provided it is in the same condition as when you received it (uninstalled, in original packaging). Simply contact our support team to initiate a return and receive a Return Merchandise Authorization (RMA) number.',
  },
  {
    keywords: ['warranty', 'coverage', 'how long', 'guarantee', 'defective'],
    question: 'What warranty do your parts come with?',
    answer:
      'Most parts come with a **one-year, unlimited mileage warranty** at no extra cost. Many parts also include extended **3-4 year warranties** for free, and select parts offer an optional **lifetime warranty** that can be purchased. The warranty covers the replacement part itself but does not include labor costs.',
  },
  {
    keywords: ['advance', 'replacement', 'warranty claim', 'broken part'],
    question: 'What is the Advance Replacement warranty option?',
    answer:
      "If you have a warranty issue, you can use our **Advance Replacement** program. You pay a temporary deposit, and we'll ship the replacement part to you immediately - before you send the defective one back. Once we receive your defective part, the deposit is refunded. This way you're never without the part you need.",
  },
  {
    keywords: ['labor', 'installation', 'mechanic', 'install cost'],
    question: 'Does the warranty cover labor or installation costs?',
    answer:
      'No, our warranty covers the **replacement part only**. It does not include labor costs for installation or removal. We recommend having parts installed by a certified mechanic to ensure proper fitment and avoid any issues.',
  },
  {
    keywords: ['warranty', 'shipping', 'who pays', 'shipping cost'],
    question: 'Who pays for warranty replacement shipping?',
    answer:
      "BuyAutoParts covers the **shipping costs** for warranty replacements within the contiguous United States. You won't have to pay anything extra to receive your replacement part.",
  },
  {
    keywords: ['find', 'search', 'parts', 'vehicle', 'selector', 'year', 'make', 'model'],
    question: 'How do I find the right parts for my vehicle?',
    answer:
      "Use our **Vehicle Selector** on the homepage. Simply choose your vehicle's **Year**, **Make**, **Model**, and then select the **Category** and **Part** you need. Our system will show only parts that are guaranteed to fit your specific vehicle. You can also search by part number if you already know what you need.",
  },
  {
    keywords: ['payment', 'pay', 'credit card', 'visa', 'mastercard', 'amex'],
    question: 'What payment methods do you accept?',
    answer:
      'We accept all major credit cards including **Visa**, **MasterCard**, **American Express**, and **Discover**. All payments are processed securely through Authorize.net (owned by Visa) using **128-bit encryption**, and our site is Security Metrics PCI compliant.',
  },
  {
    keywords: ['secure', 'safe', 'security', 'encryption', 'pci'],
    question: 'Is my payment information secure?',
    answer:
      'Yes, your payment information is completely secure. We use **Authorize.net** (owned by Visa) for payment processing with **128-bit SSL encryption**. Our website is also **Security Metrics PCI compliant**, which means your credit card data is protected to the highest industry standards.',
  },
  {
    keywords: ['price', 'match', 'beat', 'cheaper', 'competitor', 'lowest'],
    question: 'Do you offer a Price Match Guarantee?',
    answer:
      "Yes! If you find the **same manufacturer's part** with the **same part number** at a lower price from another retailer, give us a call at **1-888-907-7225** and we'll match or beat that price. We're committed to offering the best value.",
  },
  {
    keywords: ['professional', 'mechanic', 'shop', 'discount', 'bulk', 'wholesale'],
    question: 'Do you offer discounts for mechanics or auto shops?',
    answer:
      'Yes! Our **BuyAutoParts Professional** program is designed for automotive professionals. Members receive up to **10% off** all parts and enjoy **flat-rate $25 next-day shipping**. Contact us to learn more about enrolling in the program.',
  },
  {
    keywords: ['ac', 'air conditioning', 'compressor', 'condenser', 'evaporator', 'cooling'],
    question: 'What A/C and heating parts do you carry?',
    answer:
      'We carry a full line of air conditioning and heating components including **A/C Compressors**, **Complete A/C Repair Kits**, **Condensers**, **Evaporators**, **A/C Accumulators**, and **Receiver Driers**. All parts come with our Guaranteed Exact Fit promise and standard warranty.',
    topSellerCategory: 'ac',
  },
  {
    keywords: ['steering', 'rack', 'pinion', 'power steering', 'gear box', 'pump'],
    question: 'What steering parts are available?',
    answer:
      'We offer a wide selection of steering components including **Rack and Pinion** assemblies, **Steering Gear Boxes** (both power and manual), **Power Steering Pumps**, **Steering Columns**, and related accessories. Each part is guaranteed to fit your specific vehicle.',
    topSellerCategory: 'steering',
  },
  {
    keywords: ['turbo', 'turbocharger', 'boost', 'turbine'],
    question: 'Do you sell turbochargers?',
    answer:
      'Yes! We carry **turbochargers** for a wide variety of makes and models. Our turbochargers are built to OEM specifications for reliable performance. Each one comes with our standard warranty and Guaranteed Exact Fit promise. Use the vehicle selector to find the right turbocharger for your car or truck.',
    topSellerCategory: 'turbocharger',
  },
  {
    keywords: ['suspension', 'strut', 'shock', 'control arm', 'spring'],
    question: 'What suspension parts do you have?',
    answer:
      'Our suspension line includes **Struts**, **Shock Absorbers**, **Control Arms**, **Ball Joints**, **Coil Springs**, and complete **Suspension Kits**. All parts are guaranteed to fit your vehicle and come with our standard warranty.',
    topSellerCategory: 'suspension',
  },
  {
    keywords: ['drive', 'axle', 'driveshaft', 'driveline', 'cv'],
    question: 'Do you carry driveline components?',
    answer:
      'Yes, we offer a comprehensive range of driveline parts including **Drive Axles**, **Driveshafts**, **CV Joints**, **CV Axles**, and related components. These parts are manufactured to OEM specifications and come with our Guaranteed Exact Fit and standard warranty.',
    topSellerCategory: 'driveline',
  },
  {
    keywords: ['when', 'ship', 'order', 'process', 'same day', 'cutoff'],
    question: 'When will my order ship?',
    answer:
      "Most parts ship the **same day** if your order is placed before **7:30 PM EST**, Monday through Friday. Orders placed after the cutoff or on weekends will ship the next business day. You'll receive a tracking number via email once your order ships.",
  },
  {
    keywords: ['track', 'tracking', 'where', 'status', 'order status'],
    question: 'How can I track my order?',
    answer:
      "Once your order ships, you'll receive an email with your **UPS tracking number**. You can use this number to track your package on the UPS website or by contacting our customer support team at **1-888-907-7225**.",
  },
  {
    keywords: ['contact', 'phone', 'call', 'support', 'help', 'customer service', 'hours'],
    question: 'How can I contact customer support?',
    answer:
      'You can reach our team by calling **1-888-907-7225**. Sales and Customer Support are available **Monday-Friday, 9 AM - 8 PM ET**. You can also use our **Online Chat** which is available **Monday-Friday, 6 AM - 1 AM ET**. Have your order number ready for faster assistance.',
  },
  {
    keywords: ['about', 'company', 'who', 'history', 'experience', 'years'],
    question: 'Tell me about BuyAutoParts.com',
    answer:
      'BuyAutoParts.com is a **USA-owned and operated** company with over **35 years of experience** in the auto parts industry. Our main warehouse is located in **Hebron, Kentucky**, with multiple fulfillment centers across the country to ensure fast delivery. We specialize in making it easy and affordable to buy high-quality replacement auto parts online.',
  },
  {
    keywords: ['core', 'acceptable', 'condition', 'damaged', 'not accepted', 'unacceptable'],
    question: 'What condition does my core need to be in for a refund?',
    answer:
      "Your core (old part) must be **rebuildable** to qualify for a refund. Cores that are **cracked**, **broken into pieces**, **severely corroded**, or have **missing major components** may not be accepted. The housing should be intact even if internal components are worn or damaged. If your core is not accepted, we'll contact you to discuss options.",
  },
];

const MIXBOOK_CATEGORY_URLS: Record<string, { label: string; url: string }> = {
  photobooks: { label: 'Photo Books', url: 'https://www.mixbook.com/all-photo-books' },
  cards: { label: 'Cards', url: 'https://www.mixbook.com/cards' },
  calendars: { label: 'Calendars', url: 'https://www.mixbook.com/photo-calendars' },
  homedecor: { label: 'Home Decor', url: 'https://www.mixbook.com/home-decor' },
  wedding: { label: 'Wedding Photo Books', url: 'https://www.mixbook.com/wedding-photo-books' },
};

const MIXBOOK_TOP_SELLERS: Record<string, TopSellerProduct[]> = {
  photobooks: [
    {
      name: 'Blank Canvas Photo Book',
      price: '$42.99',
      brand: 'Mixbook',
      partNumber: 'Start from scratch',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/all-photo-books/blank-canvas-10?ptid=97',
    },
    {
      name: 'Minimal White Photo Book',
      price: '$42.99',
      brand: 'Mixbook',
      partNumber: 'Clean & modern',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/all-photo-books/minimal-white-5998?ptid=13503',
    },
    {
      name: 'Full Photo Travel Book',
      price: '$42.99',
      brand: 'Mixbook',
      partNumber: 'Travel themed',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/all-photo-books/full-photo-travel-7871?ptid=27382',
    },
  ],
  cards: [
    {
      name: 'Classic Ribbon Wreath Holiday Card',
      price: '$1.36',
      brand: 'Mixbook',
      partNumber: 'Real foil option',
      condition: 'Premium cardstock',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/cards/holiday-photo-cards/classic-ribbon-wreath-9649',
    },
    {
      name: 'Glory to God Foil Card',
      price: '$1.36',
      brand: 'Mixbook',
      partNumber: 'Real foil option',
      condition: 'Premium cardstock',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/cards/holiday-photo-cards/glory-to-god-foil-9645',
    },
    {
      name: 'Christmas Tree Foil Collage Card',
      price: '$1.36',
      brand: 'Mixbook',
      partNumber: 'Real foil option',
      condition: 'Premium cardstock',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/cards/holiday-photo-cards/christmas-tree-foil-collage-9654',
    },
  ],
  calendars: [
    {
      name: 'Blank Canvas Calendar',
      price: '$34.99',
      brand: 'Mixbook',
      partNumber: 'Start from scratch',
      condition: '12-month, customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/photo-calendars/custom-calendars/blank-canvas-10',
    },
    {
      name: 'Full Photo Layout Calendar',
      price: '$34.99',
      brand: 'Mixbook',
      partNumber: 'Full photo pages',
      condition: '12-month, customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/photo-calendars/custom-calendars/full-photo-layout-6798',
    },
    {
      name: 'Hand Lettered Phrases Calendar',
      price: '$34.99',
      brand: 'Mixbook',
      partNumber: 'Hand lettered design',
      condition: '12-month, customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/photo-calendars/custom-calendars/hand-lettered-phrases-calendar-8959',
    },
  ],
  homedecor: [
    {
      name: 'Canvas Print - 16x20"',
      price: '$49.99',
      brand: 'Mixbook',
      partNumber: 'MB-CVS-1620',
      condition: 'Gallery wrapped',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/home-decor/canvas-prints',
    },
    {
      name: 'Acrylic Print - 12x12"',
      price: '$59.99',
      brand: 'Mixbook',
      partNumber: 'MB-ACR-1212',
      condition: 'Crystal clear finish',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/home-decor/acrylic-prints',
    },
    {
      name: 'Metal Print - 11x14"',
      price: '$44.99',
      brand: 'Mixbook',
      partNumber: 'MB-MTL-1114',
      condition: 'HD aluminium',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/home-decor/metal-prints',
    },
  ],
  wedding: [
    {
      name: 'Bold Modern Wedding Photo Book',
      price: '$14.99',
      brand: 'Mixbook',
      partNumber: 'Modern design',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/wedding-photo-books/bold-modern-wedding-8835?ptid=32424',
    },
    {
      name: 'Editorial Wedding Coffee Table Book',
      price: '$14.99',
      brand: 'Mixbook',
      partNumber: 'Coffee table style',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/wedding-photo-books/editorial-wedding-coffee-table-book-9387?ptid=33717',
    },
    {
      name: 'Timeless Wedding Photo Book',
      price: '$14.99',
      brand: 'Mixbook',
      partNumber: 'Classic elegance',
      condition: 'Fully customizable',
      warranty: '100% Happiness Guarantee',
      url: 'https://www.mixbook.com/wedding-photo-books/timeless-wedding-7360?ptid=23569',
    },
  ],
};

const MIXBOOK_FAQ: FaqEntry[] = [
  {
    keywords: ['photo book', 'photobook', 'book', 'create', 'make', 'how'],
    question: 'How do I create a photo book on Mixbook?',
    answer:
      "Creating a photo book on Mixbook is easy and fun! Simply **choose a free customizable theme**, **upload your photos**, and let Mixbook Studio's **AI-powered automagic** arrange everything for you. You can then add your own text, change colours, and add embellishments like stickers and borders. It works on desktop and through the **Mixbook mobile app**.",
    topSellerCategory: 'photobooks',
  },
  {
    keywords: ['price', 'cost', 'pricing', 'how much', 'budget', 'affordable'],
    question: 'How much do Mixbook products cost?',
    answer:
      'Mixbook offers options to fit **any budget**. Photo books start from as low as **$14.99** for a 6x6" softcover. Hardcover books start around **$34.99**, and premium lay-flat books start at **$59.99**. Prices vary by size, cover type, and paper quality. Visit the **Photo Book Pricing** page for a full breakdown.',
  },
  {
    keywords: ['shipping', 'delivery', 'ship', 'how long', 'fast', 'time'],
    question: 'How long does shipping take?',
    answer:
      'Photo books, cards, and calendars take **1-2 business days** to produce and print. Shipping time depends on the method you choose at checkout. Mixbook ships within the **US, Canada, Europe, and other international destinations**. Use the **Shipping Estimator** on the website to see estimated delivery dates and costs for your location.',
  },
  {
    keywords: ['return', 'refund', 'guarantee', 'happiness', 'not happy', 'exchange'],
    question: 'What is your return/refund policy?',
    answer:
      "Mixbook offers a **100% Happiness Guarantee**. If you don't love your order, contact the team at **hello@mixbook.com** or via **Live Chat**. If they can't make it better, they'll **refund your order**. You can also receive **store credit** towards future Mixbook purchases as an alternative.",
  },
  {
    keywords: ['studio', 'editor', 'design', 'tool', 'ai', 'mixbook studio'],
    question: 'What is Mixbook Studio?',
    answer:
      "**Mixbook Studio** is Mixbook's AI-powered design tool that makes creating photo books, cards, and calendars incredibly easy. It **instantly organizes your photos** into ready-to-use albums and **spotlights your best shots** with a tap. You can create stunning projects in minutes, whether on desktop or the mobile app.",
  },
  {
    keywords: ['app', 'mobile', 'phone', 'ios', 'android', 'download'],
    question: 'Is there a Mixbook mobile app?',
    answer:
      'Yes! The **Mixbook app** lets you create photo books, cards, and more right from your phone. It uses AI to instantly organize your photos and create beautiful layouts. The app is available on **iOS** and makes it easy to design on the go.',
  },
  {
    keywords: ['card', 'cards', 'holiday', 'christmas', 'birthday', 'greeting', 'invitation'],
    question: 'What types of cards does Mixbook offer?',
    answer:
      'Mixbook offers a wide variety of cards including **Holiday Photo Cards**, **Save the Date Cards**, **Birth Announcement Cards**, **Wedding Invitations**, **Engagement Announcements**, and more. All cards are printed on **premium cardstock** and are fully customizable with your photos and text.',
    topSellerCategory: 'cards',
  },
  {
    keywords: ['calendar', 'calendars', 'wall', 'desk', 'monthly', 'yearly'],
    question: 'Can I create custom photo calendars?',
    answer:
      'Absolutely! Mixbook lets you create beautiful **custom photo calendars** in multiple sizes. Choose from wall calendars, desktop calendars, and poster calendars. Each month can feature your favourite photos, and you can customize dates with special events and birthdays.',
    topSellerCategory: 'calendars',
  },
  {
    keywords: ['canvas', 'print', 'wall art', 'poster', 'acrylic', 'metal', 'decor', 'home decor'],
    question: 'What home decor products are available?',
    answer:
      'Mixbook offers a range of home decor products including **Canvas Prints**, **Poster Prints**, **Acrylic Prints**, and **Metal Prints**. Turn your favourite photos into stunning wall art in various sizes. All prints come with the **100% Happiness Guarantee**.',
    topSellerCategory: 'homedecor',
  },
  {
    keywords: ['quality', 'paper', 'print quality', 'material', 'finish'],
    question: 'What is the print quality like?',
    answer:
      'Mixbook is **Rated #1 in Photo Books** and is known for excellent print quality. They use professional-grade printing techniques and offer multiple paper types including matte, semi-gloss, and premium lustre. The finish is so excellent that customers describe it as "creating a work of art."',
  },
  {
    keywords: ['layout', 'customize', 'customization', 'design', 'template', 'theme'],
    question: 'Can I customize my photo book layouts?',
    answer:
      'Yes! Mixbook offers **full customization** of your photo book layouts. You can choose different page layouts, change background designs and colours, add multiple photos per page, and incorporate text, stickers, and borders. Start with a free theme and make it uniquely yours.',
  },
  {
    keywords: ['sort', 'organize', 'photos', 'arrange', 'find', 'search'],
    question: 'How can I organize my photos in Mixbook?',
    answer:
      'Mixbook has a **"Sort by"** feature that lets you arrange photos by **Date Taken**, **Date Added**, or **File Name**. You can also **"Hide Used"** photos to avoid duplicates, and use the **search feature** to find specific photos by keyword.',
  },
  {
    keywords: ['wedding', 'guest book', 'album', 'bride', 'groom', 'marriage'],
    question: 'Do you have wedding products?',
    answer:
      'Yes! Mixbook offers a complete wedding collection including **Wedding Photo Books**, **Wedding Albums**, **Wedding Guest Books**, **Wedding Invitations**, **Save the Date Cards**, and **Engagement Announcements**. All products are fully customizable with your photos.',
    topSellerCategory: 'wedding',
  },
  {
    keywords: ['baby', 'newborn', 'first year', 'milestone', 'birth announcement'],
    question: 'Do you have baby photo book options?',
    answer:
      "Yes! Mixbook has beautiful **Baby Photo Books** to capture your little one's milestones. You can also create **Birth Announcement Cards** to share the joyful news. Choose from adorable themes designed specifically for babies, and customize every detail.",
  },
  {
    keywords: ['travel', 'vacation', 'trip', 'adventure', 'journey'],
    question: 'Can I make a travel photo book?',
    answer:
      'Absolutely! Mixbook offers dedicated **Travel Photo Books** with beautiful themes designed for vacations and adventures. Upload your travel photos, and Mixbook Studio will help you create a stunning keepsake of your journey.',
  },
  {
    keywords: ['contact', 'support', 'help', 'customer service', 'email', 'chat'],
    question: 'How do I contact Mixbook support?',
    answer:
      'You can reach Mixbook support via **Live Chat** on their website or by emailing **hello@mixbook.com**. You can also visit the **Help Center** at help.mixbook.com for answers to common questions. The support team is available **24/7** to help you.',
  },
  {
    keywords: ['track', 'order', 'status', 'tracking', 'where'],
    question: 'How can I track my order?',
    answer:
      "You can track your Mixbook order at **tracking.mixbook.com**. Once your order ships, you'll receive a tracking number via email. If you have questions about your order status, contact the support team via Live Chat or at hello@mixbook.com.",
  },
  {
    keywords: ['about', 'company', 'history', 'who', 'years', 'experience'],
    question: 'Tell me about Mixbook',
    answer:
      'Mixbook has been in the business for **19 years**, helping over **6 million happy Mixbookers** create more than **20 million projects**. They are **Rated #1 in Photo Books** and are known for their easy-to-use AI-powered design tools, exceptional print quality, and **100% Happiness Guarantee**.',
  },
  {
    keywords: ['designer', 'collection', 'premium', 'exclusive', 'themed'],
    question: 'What is the Designer Collection?',
    answer:
      'The **Designer Collection** features exclusive, premium themes created by professional designers. These curated templates give your photo books, cards, and other products a polished, magazine-quality look while still being fully customizable.',
  },
  {
    keywords: ['coupon', 'deal', 'discount', 'promo', 'sale', 'offer'],
    question: 'Are there any deals or coupons available?',
    answer:
      'Yes! Mixbook regularly offers **deals and promotions**. Check the **Deals page** at mixbook.com/mixbook-coupons for the latest offers. You can also sign up for the Mixbook email newsletter to receive **exclusive offers** and news about upcoming sales.',
  },
  {
    keywords: ['inspiration', 'ideas', 'gallery', 'examples', 'customer stories'],
    question: 'Where can I find design inspiration?',
    answer:
      'Visit the **Mixbook Inspiration Gallery** to explore stunning creations from other Mixbookers. You can also check out the **Inspiration page** for tips, ideas, and design guides to help you create the perfect photo book, card, or calendar.',
  },
];

const MIXBOOK_WEBSITE_INFO: WebsiteInfo = {
  url: 'https://www.mixbook.com',
  name: 'Mixbook',
  title: 'Mixbook',
  description:
    'Rated #1 in Photo Books. Easily create photo books, cards, calendars, and wall art with AI-powered Mixbook Studio. 19 years in the biz, 6 million+ happy Mixbookers.',
  features: [
    { icon: ShieldCheck, label: '100% Happiness Guarantee' },
    { icon: Sparkles, label: 'AI-Powered Studio' },
    { icon: RotateCcw, label: 'Rated #1 Photo Books' },
  ],
};

const MIXBOOK_EXAMPLE_QUESTIONS = [
  'How do I create a photo book on Mixbook?',
  'What types of cards and calendars does Mixbook offer?',
  'What is the return/refund policy?',
];

const MIXBOOK_FALLBACK_RESPONSE =
  "I'm sorry, I don't have a specific answer for that question. Here are some things I can help with:\n\n• **Photo Books** - creating, customizing layouts, pricing\n• **Cards** - holiday cards, save the dates, birth announcements\n• **Calendars** - wall, desktop, and poster calendars\n• **Home Decor** - canvas, acrylic, metal, and poster prints\n• **Shipping** - delivery times, international shipping\n• **Returns** - 100% Happiness Guarantee, refunds\n• **Mixbook Studio** - AI design tools, mobile app\n\nTry asking about any of these topics, or contact **hello@mixbook.com** for personalized help!";

const BUY_AUTO_PARTS_WEBSITE_INFO: WebsiteInfo = {
  url: 'https://www.buyautoparts.com',
  name: 'BuyAutoParts.com',
  title: 'Buy Auto Parts',
  description:
    'Your trusted online destination for high-quality replacement auto parts. Over 35 years of service with guaranteed exact fit, free shipping, and easy returns.',
  features: [
    { icon: ShieldCheck, label: 'Guaranteed Exact Fit' },
    { icon: Truck, label: 'Free Shipping $99+' },
    { icon: RotateCcw, label: '60-Day Easy Returns' },
  ],
};

const BUY_AUTO_PARTS_EXAMPLE_QUESTIONS = [
  "How does the 'Guaranteed Exact Fit' promise work for auto parts?",
  'What is a core deposit and how do I get my refund after returning one?',
  'Do you offer free shipping on auto parts orders?',
];

const BUY_AUTO_PARTS_FALLBACK_RESPONSE =
  "I'm sorry, I don't have a specific answer for that question. Here are some things I can help with:\n\n• **Shipping** - free shipping, overnight options, tracking\n• **Returns** - 60-day return policy, core deposits\n• **Warranty** - coverage, advance replacement\n• **Parts** - A/C, steering, turbochargers, suspension, driveline\n• **Pricing** - price match guarantee, professional discounts\n• **Orders** - payment methods, finding parts, order status\n\nTry asking about any of these topics, or call **1-888-907-7225** for personalized help!";

const MIXBOOK_WEBSITE_CONFIG: WebsiteConfig = {
  faqDatabase: MIXBOOK_FAQ,
  topSellersDb: MIXBOOK_TOP_SELLERS,
  categoryUrls: MIXBOOK_CATEGORY_URLS,
  websiteInfo: MIXBOOK_WEBSITE_INFO,
  exampleQuestions: MIXBOOK_EXAMPLE_QUESTIONS,
  fallbackResponse: MIXBOOK_FALLBACK_RESPONSE,
};

const BUY_AUTO_PARTS_WEBSITE_CONFIG: WebsiteConfig = {
  faqDatabase: BUY_AUTO_PARTS_FAQ,
  topSellersDb: BUY_AUTO_PARTS_TOP_SELLERS,
  categoryUrls: BUY_AUTO_PARTS_CATEGORY_URLS,
  websiteInfo: BUY_AUTO_PARTS_WEBSITE_INFO,
  exampleQuestions: BUY_AUTO_PARTS_EXAMPLE_QUESTIONS,
  fallbackResponse: BUY_AUTO_PARTS_FALLBACK_RESPONSE,
};

export function getMockWebsiteConfig(websiteUrl?: string): WebsiteConfig {
  if (websiteUrl?.toLowerCase().includes('mixbook.com')) {
    return MIXBOOK_WEBSITE_CONFIG;
  }

  return BUY_AUTO_PARTS_WEBSITE_CONFIG;
}

export function findBestFaqMatch(query: string, faqDatabase: FaqEntry[]): FaqEntry | null {
  const lowerQuery = query.toLowerCase();
  const words = lowerQuery.split(/\s+/);

  let bestMatch: FaqEntry | null = null;
  let bestScore = 0;

  for (const faq of faqDatabase) {
    let score = 0;

    for (const keyword of faq.keywords) {
      if (lowerQuery.includes(keyword.toLowerCase())) {
        score += 2;
      }

      for (const word of words) {
        if (keyword.toLowerCase().includes(word) && word.length > 2) {
          score += 1;
        }
      }
    }

    const questionWords = faq.question.toLowerCase().split(/\s+/);
    for (const word of words) {
      if (word.length > 2 && questionWords.some((questionWord) => questionWord.includes(word))) {
        score += 0.5;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }

  return bestScore >= 2 ? bestMatch : null;
}
