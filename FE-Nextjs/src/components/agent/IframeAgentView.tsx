import React, { useState, useRef, useEffect } from 'react';
import { Agent } from '@/types/api';
import {
    Copy,
    Check,
    Code,
    MessageSquare,
    ExternalLink,
    Globe,
    Link2,
    Send,
    BookOpen,
    Search,
    Sparkles,
    ShieldCheck,
    Truck,
    RotateCcw,
    X,
    Bot,
} from 'lucide-react';
import { toast } from 'sonner';
import { ChatInterface } from '../chat/ChatInterface';

interface IframeAgentViewProps {
    agent: Agent;
}

// ---------------------------------------------------------------------------
// FAQ Knowledge Base – 25 hardcoded Q&A pairs sourced from buyautoparts.com
// ---------------------------------------------------------------------------
interface FaqEntry {
    keywords: string[];
    question: string;
    answer: string;
    topSellerCategory?: string;
}

// ---------------------------------------------------------------------------
// Top Seller Products – real product data from buyautoparts.com
// ---------------------------------------------------------------------------
interface TopSellerProduct {
    name: string;
    price: string;
    brand: string;
    partNumber: string;
    condition: string;
    warranty: string;
    url: string;
}

// Category page URLs for "View All" links
const CATEGORY_URLS: Record<string, { label: string; url: string }> = {
    turbocharger: { label: 'Turbochargers', url: 'https://www.buyautoparts.com/autoparts/turbocharger' },
    ac: { label: 'A/C Compressors', url: 'https://www.buyautoparts.com/autoparts/a-c-compressor' },
    steering: { label: 'Rack & Pinion / Steering', url: 'https://www.buyautoparts.com/autoparts/rack-and-pinion' },
    suspension: { label: 'Shock Absorbers / Suspension', url: 'https://www.buyautoparts.com/autoparts/shock-absorber' },
    driveline: { label: 'Drive Axle Kits', url: 'https://www.buyautoparts.com/autoparts/drive-axle-kit' },
};

const TOP_SELLERS_DB: Record<string, TopSellerProduct[]> = {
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

const FAQ_DATABASE: FaqEntry[] = [
    {
        keywords: ['guaranteed', 'exact', 'fit', 'fitment', 'guarantee'],
        question: "How does the 'Guaranteed Exact Fit' promise work?",
        answer:
            "Every part sold on BuyAutoParts.com is guaranteed to fit your vehicle exactly as the original equipment did. Simply use our vehicle selector to enter your Year, Make, and Model, and we'll ensure the part is an exact match. If it doesn't fit, we'll make it right — no questions asked.",
    },
    {
        keywords: ['core', 'deposit', 'refund', 'old part', 'return core'],
        question: 'What is a core deposit and how do I get my refund?',
        answer:
            "A core deposit is a temporary charge added at checkout for certain rebuilt parts. It covers the cost of the old part (the \"core\") that gets remanufactured. Once you ship your old defective part back to us within **90 days**, we'll refund the full core deposit. Refunds typically process within **3–8 business days** after we receive it. Ship cores to: 1261 Aviation Blvd, Suite 100, Hebron, KY 41048.",
    },
    {
        keywords: ['free', 'shipping', 'ship', 'delivery', 'ground'],
        question: 'Do you offer free shipping?',
        answer:
            'Yes! We offer **free UPS Ground shipping** on all orders over **$99** within the contiguous United States. Most orders ship the **same day** if placed before **7:30 PM EST**. Ground shipping typically takes **1–5 business days** depending on your location.',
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
            'Most parts come with a **one-year, unlimited mileage warranty** at no extra cost. Many parts also include extended **3–4 year warranties** for free, and select parts offer an optional **lifetime warranty** that can be purchased. The warranty covers the replacement part itself but does not include labor costs.',
    },
    {
        keywords: ['advance', 'replacement', 'warranty claim', 'broken part'],
        question: 'What is the Advance Replacement warranty option?',
        answer:
            "If you have a warranty issue, you can use our **Advance Replacement** program. You pay a temporary deposit, and we'll ship the replacement part to you immediately — before you send the defective one back. Once we receive your defective part, the deposit is refunded. This way you're never without the part you need.",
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
            'BuyAutoParts covers the **shipping costs** for warranty replacements within the contiguous United States. You won\'t have to pay anything extra to receive your replacement part.',
    },
    {
        keywords: ['find', 'search', 'parts', 'vehicle', 'selector', 'year', 'make', 'model'],
        question: 'How do I find the right parts for my vehicle?',
        answer:
            'Use our **Vehicle Selector** on the homepage. Simply choose your vehicle\'s **Year**, **Make**, **Model**, and then select the **Category** and **Part** you need. Our system will show only parts that are guaranteed to fit your specific vehicle. You can also search by part number if you already know what you need.',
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
            'Most parts ship the **same day** if your order is placed before **7:30 PM EST**, Monday through Friday. Orders placed after the cutoff or on weekends will ship the next business day. You\'ll receive a tracking number via email once your order ships.',
    },
    {
        keywords: ['track', 'tracking', 'where', 'status', 'order status'],
        question: 'How can I track my order?',
        answer:
            'Once your order ships, you\'ll receive an email with your **UPS tracking number**. You can use this number to track your package on the UPS website or by contacting our customer support team at **1-888-907-7225**.',
    },
    {
        keywords: ['contact', 'phone', 'call', 'support', 'help', 'customer service', 'hours'],
        question: 'How can I contact customer support?',
        answer:
            'You can reach our team by calling **1-888-907-7225**. Sales and Customer Support are available **Monday–Friday, 9 AM – 8 PM ET**. You can also use our **Online Chat** which is available **Monday–Friday, 6 AM – 1 AM ET**. Have your order number ready for faster assistance.',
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
            'Your core (old part) must be **rebuildable** to qualify for a refund. Cores that are **cracked**, **broken into pieces**, **severely corroded**, or have **missing major components** may not be accepted. The housing should be intact even if internal components are worn or damaged. If your core is not accepted, we\'ll contact you to discuss options.',
    },
];

// ---------------------------------------------------------------------------
// Mixbook.com – FAQ Knowledge Base
// ---------------------------------------------------------------------------
const MIXBOOK_CATEGORY_URLS: Record<string, { label: string; url: string }> = {
    photobooks: { label: 'Photo Books', url: 'https://www.mixbook.com/all-photo-books' },
    cards: { label: 'Cards', url: 'https://www.mixbook.com/cards' },
    calendars: { label: 'Calendars', url: 'https://www.mixbook.com/photo-calendars' },
    homedecor: { label: 'Home Decor', url: 'https://www.mixbook.com/home-decor' },
    wedding: { label: 'Wedding Photo Books', url: 'https://www.mixbook.com/wedding-photo-books' },
};

const MIXBOOK_TOP_SELLERS_DB: Record<string, TopSellerProduct[]> = {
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
            name: 'Canvas Print – 16×20"',
            price: '$49.99',
            brand: 'Mixbook',
            partNumber: 'MB-CVS-1620',
            condition: 'Gallery wrapped',
            warranty: '100% Happiness Guarantee',
            url: 'https://www.mixbook.com/home-decor/canvas-prints',
        },
        {
            name: 'Acrylic Print – 12×12"',
            price: '$59.99',
            brand: 'Mixbook',
            partNumber: 'MB-ACR-1212',
            condition: 'Crystal clear finish',
            warranty: '100% Happiness Guarantee',
            url: 'https://www.mixbook.com/home-decor/acrylic-prints',
        },
        {
            name: 'Metal Print – 11×14"',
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

const MIXBOOK_FAQ_DATABASE: FaqEntry[] = [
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
            "Mixbook offers options to fit **any budget**. Photo books start from as low as **$14.99** for a 6×6\" softcover. Hardcover books start around **$34.99**, and premium lay-flat books start at **$59.99**. Prices vary by size, cover type, and paper quality. Visit the **Photo Book Pricing** page for a full breakdown.",
    },
    {
        keywords: ['shipping', 'delivery', 'ship', 'how long', 'fast', 'time'],
        question: 'How long does shipping take?',
        answer:
            'Photo books, cards, and calendars take **1–2 business days** to produce and print. Shipping time depends on the method you choose at checkout. Mixbook ships within the **US, Canada, Europe, and other international destinations**. Use the **Shipping Estimator** on the website to see estimated delivery dates and costs for your location.',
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

const MIXBOOK_WEBSITE_INFO = {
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
    "I'm sorry, I don't have a specific answer for that question. Here are some things I can help with:\n\n• **Photo Books** — creating, customizing layouts, pricing\n• **Cards** — holiday cards, save the dates, birth announcements\n• **Calendars** — wall, desktop, and poster calendars\n• **Home Decor** — canvas, acrylic, metal, and poster prints\n• **Shipping** — delivery times, international shipping\n• **Returns** — 100% Happiness Guarantee, refunds\n• **Mixbook Studio** — AI design tools, mobile app\n\nTry asking about any of these topics, or contact **hello@mixbook.com** for personalized help!";

// ---------------------------------------------------------------------------
// Website config selector – picks the right data based on agent.websiteUrl
// ---------------------------------------------------------------------------
interface WebsiteConfig {
    faqDatabase: FaqEntry[];
    topSellersDb: Record<string, TopSellerProduct[]>;
    categoryUrls: Record<string, { label: string; url: string }>;
    websiteInfo: typeof WEBSITE_INFO;
    exampleQuestions: string[];
    fallbackResponse: string;
}

function getWebsiteConfig(websiteUrl?: string): WebsiteConfig {
    if (websiteUrl && websiteUrl.toLowerCase().includes('mixbook.com')) {
        return {
            faqDatabase: MIXBOOK_FAQ_DATABASE,
            topSellersDb: MIXBOOK_TOP_SELLERS_DB,
            categoryUrls: MIXBOOK_CATEGORY_URLS,
            websiteInfo: MIXBOOK_WEBSITE_INFO,
            exampleQuestions: MIXBOOK_EXAMPLE_QUESTIONS,
            fallbackResponse: MIXBOOK_FALLBACK_RESPONSE,
        };
    }
    // Default: BuyAutoParts
    return {
        faqDatabase: FAQ_DATABASE,
        topSellersDb: TOP_SELLERS_DB,
        categoryUrls: CATEGORY_URLS,
        websiteInfo: WEBSITE_INFO,
        exampleQuestions: EXAMPLE_QUESTIONS,
        fallbackResponse: FALLBACK_RESPONSE,
    };
}

// ---------------------------------------------------------------------------
// Simple keyword-based FAQ matcher
// ---------------------------------------------------------------------------
function findBestFaqMatch(query: string, faqDatabase: FaqEntry[]): FaqEntry | null {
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
        // Boost score if the question text itself matches
        const qWords = faq.question.toLowerCase().split(/\s+/);
        for (const word of words) {
            if (word.length > 2 && qWords.some((qw) => qw.includes(word))) {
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

// ---------------------------------------------------------------------------
// Chat message type
// ---------------------------------------------------------------------------
interface ChatMessage {
    id: string;
    role: 'user' | 'bot';
    content: string;
    timestamp: Date;
    products?: TopSellerProduct[];
    categoryUrl?: string;
    categoryLabel?: string;
}

// Predefined example questions (BuyAutoParts default)
const EXAMPLE_QUESTIONS = [
    "How does the 'Guaranteed Exact Fit' promise work for auto parts?",
    "What is a core deposit and how do I get my refund after returning one?",
    "Do you offer free shipping on auto parts orders?",
];

const WEBSITE_INFO = {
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

const FALLBACK_RESPONSE =
    "I'm sorry, I don't have a specific answer for that question. Here are some things I can help with:\n\n• **Shipping** — free shipping, overnight options, tracking\n• **Returns** — 60-day return policy, core deposits\n• **Warranty** — coverage, advance replacement\n• **Parts** — A/C, steering, turbochargers, suspension, driveline\n• **Pricing** — price match guarantee, professional discounts\n• **Orders** — payment methods, finding parts, order status\n\nTry asking about any of these topics, or call **1-888-907-7225** for personalized help!";

// ==========================================================================
// COMPONENT
// ==========================================================================

export const IframeAgentView: React.FC<IframeAgentViewProps> = ({ agent }) => {
    // Select the correct website config based on the agent's crawled URL
    const siteConfig = getWebsiteConfig(agent.websiteUrl);

    const [copied, setCopied] = useState(false);
    const [linkCopied, setLinkCopied] = useState(false);
    const [showChat, setShowChat] = useState(false);
    const [showFullPreview, setShowFullPreview] = useState(false);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputValue, setInputValue] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const chatEndRef = useRef<HTMLDivElement>(null);

    const embedUrl = `https://agent-builder.com/embed/${agent.id}`;
    const embedCode = `<iframe
  src="${embedUrl}"
  width="100%"
  height="600px"
  frameborder="0"
></iframe>`;

    // Auto-scroll to bottom when messages change
    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    const handleCopyCode = () => {
        navigator.clipboard.writeText(embedCode);
        setCopied(true);
        toast.success('Embed code copied!');
        setTimeout(() => setCopied(false), 2000);
    };

    const handleCopyLink = () => {
        navigator.clipboard.writeText(embedUrl);
        setLinkCopied(true);
        toast.success('iFrame link copied!');
        setTimeout(() => setLinkCopied(false), 2000);
    };

    // Detect if the user is asking about top/best sellers
    const isTopSellerQuery = (query: string): boolean => {
        const lower = query.toLowerCase();
        const sellerKeywords = ['top', 'best', 'popular', 'seller', 'selling', 'rated', 'recommended'];
        return sellerKeywords.some((kw) => lower.includes(kw));
    };

    const handleSendMessage = (text: string) => {
        const trimmed = text.trim();
        if (!trimmed) return;

        // Add user message
        const userMsg: ChatMessage = {
            id: `user-${Date.now()}`,
            role: 'user',
            content: trimmed,
            timestamp: new Date(),
        };
        setMessages((prev) => [...prev, userMsg]);
        setInputValue('');
        setIsTyping(true);

        // Simulate a short delay for "thinking"
        setTimeout(() => {
            const match = findBestFaqMatch(trimmed, siteConfig.faqDatabase);
            const wantsTopSellers = isTopSellerQuery(trimmed);
            let products: TopSellerProduct[] | undefined;

            // Show products whenever the matched FAQ has a category
            if (match?.topSellerCategory) {
                products = siteConfig.topSellersDb[match.topSellerCategory];
            }

            const categoryLabel = match?.topSellerCategory
                ? match.topSellerCategory === 'ac'
                    ? 'A/C Compressor'
                    : match.topSellerCategory === 'driveline'
                        ? 'Drive Axle'
                        : match.topSellerCategory.charAt(0).toUpperCase() + match.topSellerCategory.slice(1)
                : '';

            const catInfo = match?.topSellerCategory ? siteConfig.categoryUrls[match.topSellerCategory] : undefined;

            let botContent: string;
            if (wantsTopSellers && products) {
                botContent = `Here are the **top 3 best-selling ${categoryLabel}** products on ${siteConfig.websiteInfo.name}:`;
            } else if (match) {
                botContent = products
                    ? `${match.answer}\n\nHere are some popular **${categoryLabel}** products:`
                    : match.answer;
            } else {
                botContent = siteConfig.fallbackResponse;
            }

            const botMsg: ChatMessage = {
                id: `bot-${Date.now()}`,
                role: 'bot',
                content: botContent,
                timestamp: new Date(),
                products,
                categoryUrl: products ? catInfo?.url : undefined,
                categoryLabel: products ? catInfo?.label : undefined,
            };
            setMessages((prev) => [...prev, botMsg]);
            setIsTyping(false);
        }, 600 + Math.random() * 400);
    };

    // Render markdown-like bold text
    const renderBotText = (text: string) => {
        const parts = text.split(/(\*\*[^*]+\*\*)/g);
        return parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return (
                    <strong key={i} className="text-[var(--text-primary)] font-semibold">
                        {part.slice(2, -2)}
                    </strong>
                );
            }
            // Handle newlines
            return part.split('\n').map((line, j) => (
                <React.Fragment key={`${i}-${j}`}>
                    {j > 0 && <br />}
                    {line}
                </React.Fragment>
            ));
        });
    };

    return (
        <div className="flex h-full bg-[var(--bg-secondary)] overflow-hidden">
            {/* Left Panel: Website Preview + Embed Code */}
            <div
                className="flex-1 flex flex-col overflow-y-auto"
                style={{ scrollbarWidth: 'thin' }}
            >
                {/* Hero / Website Preview Section */}
                <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-0">
                    <div className="max-w-2xl w-full">
                        {/* Website Card */}
                        <div className="bg-[var(--bg-card)] rounded-[24px] border border-[var(--border-primary)] overflow-hidden shadow-xl">
                            {/* Website Header */}
                            <div className="p-8 pb-6">
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 rounded-xl bg-[var(--accent-secondary)]/10 flex items-center justify-center border border-[var(--border-primary)]">
                                        <Globe className="w-5 h-5 text-[var(--accent-secondary)]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs text-[var(--text-muted)] font-medium truncate">
                                            {siteConfig.websiteInfo.url}
                                        </p>
                                    </div>
                                    <a
                                        href={siteConfig.websiteInfo.url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="p-2 rounded-lg hover:bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                    </a>
                                </div>

                                {/* Title Area */}
                                <h1
                                    className="text-3xl font-bold text-[var(--text-primary)] mb-3 tracking-tight"
                                    style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
                                >
                                    {siteConfig.websiteInfo.title}
                                </h1>
                                <p className="text-[var(--text-secondary)] text-sm leading-relaxed mb-6">
                                    {siteConfig.websiteInfo.description}
                                </p>

                                {/* Feature Badges */}
                                <div className="flex flex-wrap gap-2">
                                    {siteConfig.websiteInfo.features.map((feature) => (
                                        <div
                                            key={feature.label}
                                            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-tertiary)] border border-[var(--border-primary)]"
                                        >
                                            <feature.icon className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                                                {feature.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Chat Prompt Bar */}
                            <div className="px-8 pb-6">
                                <button
                                    onClick={() => setShowChat(true)}
                                    className="w-full flex items-center gap-3 p-4 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-primary)] hover:border-[var(--border-focus)] transition-all group cursor-pointer"
                                >
                                    <Search className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors" />
                                    <span className="text-sm text-[var(--text-muted)] group-hover:text-[var(--text-secondary)] transition-colors">
                                        Ask about {siteConfig.websiteInfo.name}...
                                    </span>
                                    <div className="ml-auto flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)]">
                                        <Sparkles className="w-3 h-3 text-[var(--accent-secondary)]" />
                                        <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                                            AI
                                        </span>
                                    </div>
                                </button>
                            </div>

                            {/* Embed Code Section */}
                            <div className="border-t border-[var(--border-primary)]">
                                <div className="px-8 py-5 flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-[var(--accent-secondary)]/10 flex items-center justify-center">
                                            <Code className="w-4 h-4 text-[var(--accent-secondary)]" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-bold text-[var(--text-primary)]">
                                                Embed {agent.name}
                                            </h3>
                                            <p className="text-xs text-[var(--text-muted)]">
                                                Add the chatbot to your website
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleCopyLink}
                                        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-tertiary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-primary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all active:scale-95"
                                    >
                                        {linkCopied ? (
                                            <Check className="w-3.5 h-3.5 text-[var(--color-success)]" />
                                        ) : (
                                            <Link2 className="w-3.5 h-3.5" />
                                        )}
                                        {linkCopied ? 'Link Copied!' : 'Copy iFrame Link'}
                                    </button>
                                </div>

                                <div className="px-8 pb-6">
                                    <div className="relative group rounded-2xl overflow-hidden bg-[var(--bg-code-block)] border border-[var(--border-primary)]">
                                        <pre className="text-[var(--text-code)] font-mono text-sm overflow-x-auto p-5 leading-relaxed">
                                            <code>{embedCode}</code>
                                        </pre>
                                        <button
                                            onClick={handleCopyCode}
                                            className="absolute top-3 right-3 p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all active:scale-95"
                                            title="Copy embed code"
                                        >
                                            {copied ? (
                                                <Check className="w-4 h-4" />
                                            ) : (
                                                <Copy className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ============================================================ */}
            {/* Right Panel: Ask AI Chat (Expandable)                        */}
            {/* ============================================================ */}
            {showChat && (
                <div
                    className="w-[480px] flex flex-col bg-[var(--bg-card)] border-l border-[var(--border-primary)] shadow-2xl"
                    style={{
                        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                >
                    {/* Chat Header */}
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)]">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                            Ask AI
                        </span>
                        <div className="flex items-center gap-1">
                            <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-primary)]">
                                <Sparkles className="w-3 h-3" />
                                Ask Docs
                            </button>
                            <button
                                onClick={() => setShowChat(false)}
                                className="ml-1 p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Chat Body */}
                    <div className="flex-1 overflow-y-auto p-6" style={{ scrollbarWidth: 'thin' }}>
                        {/* Bot Welcome Message */}
                        <div className="flex gap-4 mb-8">
                            <div className="w-10 h-10 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0">
                                <BookOpen className="w-5 h-5 text-[var(--text-secondary)]" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-[var(--text-primary)] mb-2">
                                    Hi!
                                </p>
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
                                    I&apos;m an AI assistant trained on documentation, help articles,
                                    and other content.
                                </p>
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                                    Ask me anything about{' '}
                                    <span className="font-bold text-[var(--text-primary)]">
                                        {siteConfig.websiteInfo.name}
                                    </span>{' '}
                                    .
                                </p>
                            </div>
                        </div>

                        {/* Example Questions (only show when no messages) */}
                        {messages.length === 0 && (
                            <div className="mb-6">
                                <p className="text-[10px] font-semibold text-[var(--text-muted)] uppercase tracking-[0.15em] mb-4">
                                    Example Questions
                                </p>
                                <div className="flex flex-col gap-2.5">
                                    {siteConfig.exampleQuestions.map((question, index) => (
                                        <button
                                            key={index}
                                            onClick={() => handleSendMessage(question)}
                                            className="text-left px-4 py-3 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--border-focus)] transition-all"
                                        >
                                            {question}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Chat Messages */}
                        {messages.map((msg) => (
                            <div key={msg.id}>
                                <div
                                    className={`mb-4 flex ${msg.role === 'user' ? 'justify-end' : 'gap-3'}`}
                                >
                                    {msg.role === 'bot' && (
                                        <div className="w-8 h-8 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0 mt-0.5">
                                            <Bot className="w-4 h-4 text-[var(--accent-secondary)]" />
                                        </div>
                                    )}
                                    <div
                                        className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${msg.role === 'user'
                                            ? 'bg-[var(--accent-secondary)] text-white rounded-br-md'
                                            : 'bg-[var(--bg-tertiary)] border border-[var(--border-primary)] text-[var(--text-secondary)] rounded-bl-md'
                                            }`}
                                    >
                                        {msg.role === 'bot'
                                            ? renderBotText(msg.content)
                                            : msg.content}
                                    </div>
                                </div>

                                {/* Product Cards */}
                                {msg.products && msg.products.length > 0 && (
                                    <div className="ml-11 mb-4 flex flex-col gap-2.5">
                                        {/* Category Title Header */}
                                        {msg.categoryLabel && msg.categoryUrl && (
                                            <a
                                                href={msg.categoryUrl}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-secondary)]/10 border border-[var(--accent-secondary)]/20 hover:bg-[var(--accent-secondary)]/20 transition-all group"
                                            >
                                                <span className="text-xs">🏷️</span>
                                                <span className="text-xs font-bold text-[var(--accent-secondary)] group-hover:underline">
                                                    {msg.categoryLabel}
                                                </span>
                                                <ExternalLink className="w-3 h-3 text-[var(--accent-secondary)] opacity-60 group-hover:opacity-100 transition-opacity ml-auto" />
                                            </a>
                                        )}

                                        {msg.products.map((product, idx) => (
                                            <a
                                                key={idx}
                                                href={product.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block rounded-xl border border-[var(--border-primary)] bg-[var(--bg-card)] hover:border-[var(--border-focus)] hover:shadow-lg transition-all overflow-hidden group"
                                            >
                                                <div className="p-3.5">
                                                    {/* Price + Badge row */}
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-lg font-bold text-[var(--accent-secondary)]">
                                                            {product.price}
                                                        </span>
                                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400">
                                                            🚚 Free Shipping
                                                        </span>
                                                    </div>

                                                    {/* Product name */}
                                                    <p className="text-xs font-semibold text-[var(--text-primary)] mb-2.5 leading-snug group-hover:text-[var(--accent-secondary)] transition-colors">
                                                        {product.name}
                                                    </p>

                                                    {/* Details grid */}
                                                    <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Brand:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.brand}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Part #:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.partNumber}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Condition:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.condition}</span>
                                                        </div>
                                                        <div className="flex items-center gap-1.5">
                                                            <span className="text-[10px] text-[var(--text-muted)] font-medium">Warranty:</span>
                                                            <span className="text-[10px] text-[var(--text-secondary)] font-semibold">{product.warranty}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* Typing Indicator */}
                        {isTyping && (
                            <div className="mb-4 flex gap-3">
                                <div className="w-8 h-8 rounded-lg bg-[var(--bg-tertiary)] border border-[var(--border-primary)] flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <Bot className="w-4 h-4 text-[var(--accent-secondary)]" />
                                </div>
                                <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-[var(--bg-tertiary)] border border-[var(--border-primary)]">
                                    <div className="flex items-center gap-1.5">
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0s',
                                            }}
                                        />
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0.2s',
                                            }}
                                        />
                                        <div
                                            className="w-2 h-2 rounded-full bg-[var(--text-muted)]"
                                            style={{
                                                animation: 'typingDot 1.4s infinite ease-in-out',
                                                animationDelay: '0.4s',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input */}
                    <div className="p-4 border-t border-[var(--border-primary)] bg-[var(--bg-tertiary)]">
                        <div className="flex items-center gap-2 bg-[var(--bg-input)] rounded-2xl border border-[var(--border-primary)] px-4 py-3">
                            <input
                                type="text"
                                value={inputValue}
                                onChange={(e) => setInputValue(e.target.value)}
                                placeholder="How do I get started?"
                                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleSendMessage(inputValue);
                                    }
                                }}
                                disabled={isTyping}
                            />
                            <button
                                className="p-2 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors active:scale-95 disabled:opacity-40"
                                onClick={() => handleSendMessage(inputValue)}
                                disabled={isTyping || !inputValue.trim()}
                            >
                                <Send className="w-4 h-4" />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Full Chat Preview (Test Chatbot) */}
            {showFullPreview && (
                <div
                    className="w-[450px] border-l border-[var(--border-primary)] bg-[var(--bg-primary)] flex flex-col shadow-2xl"
                    style={{
                        animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                >
                    <div className="p-4 border-b border-[var(--border-primary)] bg-[var(--bg-card)] flex items-center justify-between">
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                            Preview: {agent.name}
                        </h3>
                        <button
                            onClick={() => setShowFullPreview(false)}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                    <div className="flex-1 overflow-hidden relative">
                        <ChatInterface agent={agent} onBack={() => { }} isPreview={true} />
                    </div>
                </div>
            )}

            {/* Animations */}
            <style jsx>{`
                @keyframes slideInRight {
                    from {
                        transform: translateX(100%);
                        opacity: 0;
                    }
                    to {
                        transform: translateX(0);
                        opacity: 1;
                    }
                }
                @keyframes typingDot {
                    0%,
                    80%,
                    100% {
                        opacity: 0.3;
                        transform: scale(0.8);
                    }
                    40% {
                        opacity: 1;
                        transform: scale(1);
                    }
                }
            `}</style>
        </div>
    );
};
